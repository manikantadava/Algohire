import os
import uuid
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from database import Database
from processor import VideoProcessor

# Initialize Flask app
app = Flask(__name__, static_folder='static')
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'outputs'
ALLOWED_EXTENSIONS = {'mp4', 'mov', 'avi', 'webm', 'mkv'}
MAX_FILE_SIZE = 200 * 1024 * 1024  # 200 MB

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# Initialize database and processor
db = Database()
processor = VideoProcessor(db, num_workers=2)
processor.start()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# Serve frontend
@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

# API Routes
@app.route('/api/upload', methods=['POST'])
def upload_video():
    """Upload video(s) and create processing tasks"""
    try:
        # Check if files are present
        if 'videos' not in request.files:
            # Fallback to single 'video' for backward compatibility
            if 'video' not in request.files:
                return jsonify({'error': 'No video file(s) provided'}), 400
            files = [request.files['video']]
        else:
            files = request.files.getlist('videos')
        
        if not files or all(f.filename == '' for f in files):
            return jsonify({'error': 'No file selected'}), 400
        
        # Get user info (optional)
        username = request.form.get('username', 'anonymous')
        user_id = db.create_user(username)
        
        # Get format configurations
        formats_json = request.form.get('formats', '[]')
        is_batch = request.form.get('is_batch', 'false') == 'true'
        
        import json
        try:
            format_configs = json.loads(formats_json)
        except:
            format_configs = [{'container': 'mp4', 'codec': 'h264', 'resolution': '720p', 'quality': 'medium'}]
        
        # Create batch ID if batch upload
        batch_id = str(uuid.uuid4()) if is_batch and len(files) > 1 else None
        
        all_videos = []
        all_tasks = []
        
        # Process each video file
        for file in files:
            if file.filename == '':
                continue
                
            if not allowed_file(file.filename):
                continue
            
            # Save uploaded file
            video_id = str(uuid.uuid4())
            filename = secure_filename(file.filename)
            file_ext = filename.rsplit('.', 1)[1].lower()
            saved_filename = f"{video_id}.{file_ext}"
            upload_path = os.path.join(UPLOAD_FOLDER, saved_filename)
            
            file.save(upload_path)
            file_size = os.path.getsize(upload_path)
            
            # Create video record
            db.create_video(
                video_id=video_id,
                user_id=user_id,
                filename=saved_filename,
                original_name=filename,
                file_size=file_size,
                upload_path=upload_path
            )
            
            all_videos.append({
                'id': video_id,
                'filename': filename,
                'size': file_size
            })
            
            # Create tasks for each format configuration
            for fmt in format_configs:
                task_id = str(uuid.uuid4())
                output_format = fmt.get('container', 'mp4')
                resolution = fmt.get('resolution', '720p')
                codec = fmt.get('codec', 'h264')
                quality = fmt.get('quality', 'medium')
                
                db.create_task(task_id, video_id, output_format, resolution)
                all_tasks.append({
                    'id': task_id,
                    'video_id': video_id,
                    'format': output_format,
                    'codec': codec,
                    'resolution': resolution,
                    'quality': quality,
                    'state': 'QUEUED'
                })
        
        return jsonify({
            'success': True,
            'batch_id': batch_id,
            'videos': all_videos,
            'tasks': all_tasks,
            'total_videos': len(all_videos),
            'total_tasks': len(all_tasks)
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/videos', methods=['GET'])
def get_videos():
    """Get all videos"""
    try:
        videos = db.get_all_videos()
        return jsonify(videos), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/videos/<video_id>/tasks', methods=['GET'])
def get_video_tasks(video_id):
    """Get all tasks for a specific video"""
    try:
        tasks = db.get_tasks_by_video(video_id)
        return jsonify(tasks), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/tasks', methods=['GET'])
def get_all_tasks():
    """Get all tasks"""
    try:
        tasks = db.get_all_tasks()
        return jsonify(tasks), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/tasks/<task_id>', methods=['GET'])
def get_task(task_id):
    """Get specific task details"""
    try:
        task = db.get_task(task_id)
        if not task:
            return jsonify({'error': 'Task not found'}), 404
        return jsonify(task), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download/<task_id>', methods=['GET'])
def download_output(task_id):
    """Download processed video"""
    try:
        task = db.get_task(task_id)
        if not task:
            return jsonify({'error': 'Task not found'}), 404
        
        if task['state'] != 'COMPLETED':
            return jsonify({'error': 'Task not completed yet'}), 400
        
        output_path = task['output_path']
        if not output_path or not os.path.exists(output_path):
            return jsonify({'error': 'Output file not found'}), 404
        
        return send_file(
            output_path,
            as_attachment=True,
            download_name=os.path.basename(output_path)
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get system statistics"""
    try:
        all_tasks = db.get_all_tasks()
        stats = {
            'total_videos': len(db.get_all_videos()),
            'total_tasks': len(all_tasks),
            'queued': len([t for t in all_tasks if t['state'] == 'QUEUED']),
            'processing': len([t for t in all_tasks if t['state'] == 'PROCESSING']),
            'completed': len([t for t in all_tasks if t['state'] == 'COMPLETED']),
            'failed': len([t for t in all_tasks if t['state'] == 'FAILED'])
        }
        return jsonify(stats), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("🚀 Starting Async Video Processing System...")
    print("📊 Databases initialized")
    print("🎬 Video processor started")
    print("🌐 Server running at http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
