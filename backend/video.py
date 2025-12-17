import os
import sys
import subprocess
import webbrowser
import time
from threading import Timer

def check_python_version():
    """Ensure Python 3.7+"""
    if sys.version_info < (3, 7):
        print("❌ Python 3.7 or higher is required")
        sys.exit(1)

def install_dependencies():
    """Install required Python packages"""
    print("📦 Installing dependencies...")
    try:
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "-r", "requirements.txt"],
            check=True,
            capture_output=True
        )
        print("✅ Dependencies installed successfully")
    except subprocess.CalledProcessError as e:
        print("❌ Failed to install dependencies")
        print(e.stderr.decode())
        sys.exit(1)

def check_ffmpeg():
    """Check if FFmpeg is installed"""
    # First check if ffmpeg is in PATH
    try:
        subprocess.run(
            ["ffmpeg", "-version"],
            capture_output=True,
            check=True
        )
        print("✅ FFmpeg found in PATH")
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        pass
    
    # Check for local ffmpeg installation
    local_ffmpeg = os.path.join(os.path.dirname(__file__), "ffmpeg", "ffmpeg.exe")
    if os.path.exists(local_ffmpeg):
        # Add to PATH for this session
        ffmpeg_dir = os.path.dirname(local_ffmpeg)
        os.environ['PATH'] = ffmpeg_dir + os.pathsep + os.environ['PATH']
        print("✅ Using local FFmpeg installation")
        return True
    
    # FFmpeg not found, offer to install
    print("\n⚠️  FFmpeg not found")
    print("   Video processing requires FFmpeg.")
    print("\n   Would you like to install FFmpeg automatically? (y/n)")
    
    try:
        response = input("   > ").strip().lower()
        if response == 'y':
            print("\n🔧 Installing FFmpeg...")
            result = subprocess.run([sys.executable, "install_ffmpeg.py"], check=False)
            if result.returncode == 0:
                # Check again after installation
                local_ffmpeg = os.path.join(os.path.dirname(__file__), "ffmpeg", "ffmpeg.exe")
                if os.path.exists(local_ffmpeg):
                    ffmpeg_dir = os.path.dirname(local_ffmpeg)
                    os.environ['PATH'] = ffmpeg_dir + os.pathsep + os.environ['PATH']
                    return True
            print("\n⚠️  Automatic installation failed.")
        
        print("\n   Manual installation:")
        print("   1. Run: python install_ffmpeg.py")
        print("   2. Or download from: https://ffmpeg.org/download.html")
        print("\n   The application will start, but video processing will fail without FFmpeg.")
        return False
    except (KeyboardInterrupt, EOFError):
        print("\n   Skipping FFmpeg installation.")
        print("   The application will start, but video processing will fail without FFmpeg.")
        return False

def open_browser():
    """Open browser after a short delay"""
    time.sleep(2)
    webbrowser.open('http://localhost:5000')

def main():
    print("=" * 60)
    print("🎬 ASYNC VIDEO PROCESSING SYSTEM")
    print("=" * 60)
    
    # Check Python version
    check_python_version()
    
    # Install dependencies
    install_dependencies()
    
    # Check FFmpeg
    check_ffmpeg()
    
    # Initialize databases (will be created by app.py on first run)
    print("📊 Databases will be initialized on first run")
    
    # Open browser after delay
    Timer(2.0, open_browser).start()
    
    # Start Flask application
    print("\n" + "=" * 60)
    print("🚀 Starting server...")
    print("🌐 Application will open at: http://localhost:5000")
    print("=" * 60)
    print("\nPress Ctrl+C to stop the server\n")
    
    try:
        # Run Flask app
        subprocess.run([sys.executable, "app.py"], check=True)
    except KeyboardInterrupt:
        print("\n\n👋 Shutting down gracefully...")
        print("✅ Server stopped")
    except subprocess.CalledProcessError as e:
        print(f"\n❌ Server error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()