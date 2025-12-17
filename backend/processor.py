import os
import time
import subprocess
from queue import Queue
from threading import Thread
from typing import Dict, Any
from database import Database

class VideoProcessor:
    def __init__(self, db: Database, num_workers: int = 2):
        self.db = db
        self.task_queue = Queue()
        self.num_workers = num_workers
        self.workers = []
        self.running = False
        
        # Ensure output directories exist
        os.makedirs('uploads', exist_ok=True)
        os.makedirs('outputs', exist_ok=True)
    
    def start(self):
        """Start worker threads"""
        self.running = True
        for i in range(self.num_workers):
            worker = Thread(target=self._worker, daemon=True, name=f'Worker-{i+1}')
            worker.start()
            self.workers.append(worker)
        
        # Start queue monitor thread
        monitor = Thread(target=self._queue_monitor, daemon=True, name='QueueMonitor')
        monitor.start()
        
        print(f"✓ Started {self.num_workers} video processing workers")
    
    def stop(self):
        """Stop all workers"""
        self.running = False
        for worker in self.workers:
            worker.join(timeout=5)
    
    def _queue_monitor(self):
        """Monitor database for new queued tasks"""
        while self.running:
            try:
                queued_tasks = self.db.get_queued_tasks()
                for task in queued_tasks:
                    # Check if task is already in queue
                    if not any(item['id'] == task['id'] for item in list(self.task_queue.queue)):
                        self.task_queue.put(task)
                        print(f"📋 Added task {task['id']} to processing queue")
                
                time.sleep(2)  # Check every 2 seconds
            except Exception as e:
                print(f"❌ Queue monitor error: {e}")
                time.sleep(5)
    
    def _worker(self):
        """Worker thread that processes tasks from the queue"""
        while self.running:
            try:
                task = self.task_queue.get(timeout=1)
                self._process_task(task)
                self.task_queue.task_done()
            except:
                continue
    
    def _process_task(self, task: Dict[str, Any]):
        """Process a single video task"""
        task_id = task['id']
        video_id = task['video_id']
        output_format = task['output_format']
        resolution = task['resolution']
        
        try:
            print(f"🎬 Processing task {task_id} (format: {output_format}, resolution: {resolution})")
            
            # Update state to PROCESSING
            self.db.update_task_state(task_id, 'PROCESSING')
            
            # Get video info
            video = self.db.get_video(video_id)
            if not video:
                raise Exception(f"Video {video_id} not found")
            
            input_path = video['upload_path']
            if not os.path.exists(input_path):
                raise Exception(f"Input file not found: {input_path}")
            
            # Generate output filename
            output_filename = f"{video_id}_{resolution}.{output_format}"
            output_path = os.path.join('outputs', output_filename)
            
            # Process video with FFmpeg
            self._convert_video(input_path, output_path, output_format, resolution)
            
            # Update state to COMPLETED
            self.db.update_task_state(task_id, 'COMPLETED', output_path=output_path)
            print(f"✅ Task {task_id} completed successfully")
            
        except Exception as e:
            error_msg = str(e)
            print(f"❌ Task {task_id} failed: {error_msg}")
            self.db.update_task_state(task_id, 'FAILED', error_message=error_msg)
    
    def _convert_video(self, input_path: str, output_path: str, 
                       output_format: str, resolution: str):
        """Convert video using FFmpeg"""
        
        # Check for local FFmpeg first
        local_ffmpeg = os.path.join(os.path.dirname(__file__), "ffmpeg", "ffmpeg.exe")
        ffmpeg_cmd = local_ffmpeg if os.path.exists(local_ffmpeg) else 'ffmpeg'
        
        # Resolution mapping
        resolution_map = {
            '360p': '640:360',
            '480p': '854:480',
            '720p': '1280:720',
            '1080p': '1920:1080'
        }
        
        scale = resolution_map.get(resolution, '1280:720')
        
        # Build FFmpeg command
        cmd = [
            ffmpeg_cmd,
            '-i', input_path,
            '-vf', f'scale={scale}',
            '-c:v', 'libx264',
            '-preset', 'fast',
            '-crf', '23',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-y',  # Overwrite output file
            output_path
        ]
        
        # For WebM format, use different codecs
        if output_format.lower() == 'webm':
            cmd = [
                ffmpeg_cmd,
                '-i', input_path,
                '-vf', f'scale={scale}',
                '-c:v', 'libvpx-vp9',
                '-crf', '30',
                '-b:v', '0',
                '-c:a', 'libopus',
                '-b:a', '128k',
                '-y',
                output_path
            ]
        
        # Run FFmpeg
        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=300  # 5 minute timeout
            )
            
            if result.returncode != 0:
                raise Exception(f"FFmpeg error: {result.stderr.decode()[:200]}")
                
        except subprocess.TimeoutExpired:
            raise Exception("Video processing timeout (5 minutes)")
        except FileNotFoundError:
            raise Exception("FFmpeg not found. Please install FFmpeg and add it to PATH")
