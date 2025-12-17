import os
import sys
import urllib.request
import zipfile
import shutil
from pathlib import Path

def download_ffmpeg_windows():
    """Download and install FFmpeg for Windows"""
    print("=" * 60)
    print("📥 FFmpeg Installation for Windows")
    print("=" * 60)
    
    # FFmpeg download URL (essentials build from gyan.dev)
    ffmpeg_url = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip"
    
    # Create ffmpeg directory in project
    project_dir = Path(__file__).parent
    ffmpeg_dir = project_dir / "ffmpeg"
    ffmpeg_dir.mkdir(exist_ok=True)
    
    zip_path = ffmpeg_dir / "ffmpeg.zip"
    
    print(f"\n📦 Downloading FFmpeg from {ffmpeg_url}")
    print("   This may take a few minutes (size: ~70 MB)...\n")
    
    try:
        # Download with progress
        def download_progress(block_num, block_size, total_size):
            downloaded = block_num * block_size
            percent = min(100, (downloaded / total_size) * 100)
            bar_length = 40
            filled = int(bar_length * percent / 100)
            bar = '█' * filled + '░' * (bar_length - filled)
            print(f'\r   [{bar}] {percent:.1f}%', end='', flush=True)
        
        urllib.request.urlretrieve(ffmpeg_url, zip_path, download_progress)
        print("\n\n✅ Download complete!")
        
        # Extract
        print("\n📂 Extracting FFmpeg...")
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(ffmpeg_dir)
        
        # Find the bin directory
        extracted_dirs = [d for d in ffmpeg_dir.iterdir() if d.is_dir() and d.name.startswith('ffmpeg-')]
        if not extracted_dirs:
            raise Exception("Could not find extracted FFmpeg directory")
        
        bin_dir = extracted_dirs[0] / "bin"
        
        # Copy executables to ffmpeg root
        for exe in bin_dir.glob("*.exe"):
            shutil.copy2(exe, ffmpeg_dir)
        
        # Clean up
        zip_path.unlink()
        shutil.rmtree(extracted_dirs[0])
        
        print("✅ FFmpeg extracted successfully!")
        
        # Add to PATH for current session
        ffmpeg_path = str(ffmpeg_dir.absolute())
        os.environ['PATH'] = ffmpeg_path + os.pathsep + os.environ['PATH']
        
        print(f"\n✅ FFmpeg installed to: {ffmpeg_path}")
        print("\n" + "=" * 60)
        print("🎉 Installation Complete!")
        print("=" * 60)
        print("\nFFmpeg has been installed locally in your project.")
        print("The application will now use this local FFmpeg installation.")
        
        return True
        
    except Exception as e:
        print(f"\n\n❌ Installation failed: {e}")
        print("\nManual installation instructions:")
        print("1. Download FFmpeg from: https://www.gyan.dev/ffmpeg/builds/")
        print("2. Extract the zip file")
        print("3. Add the 'bin' folder to your system PATH")
        return False

if __name__ == "__main__":
    if sys.platform != "win32":
        print("This installer is for Windows only.")
        print("\nFor other systems:")
        print("  - macOS: brew install ffmpeg")
        print("  - Linux: sudo apt install ffmpeg")
        sys.exit(1)
    
    download_ffmpeg_windows()
