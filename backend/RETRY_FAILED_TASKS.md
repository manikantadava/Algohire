# How to Retry Failed Tasks

If you have failed tasks due to missing FFmpeg, follow these steps:

## Option 1: Delete and Re-upload
1. The easiest way is to simply upload your video again
2. The new tasks will process correctly with FFmpeg installed

## Option 2: Manual Database Reset (Advanced)
If you want to retry the existing failed tasks:

1. Stop the server (Ctrl+C)
2. Delete the databases:
   ```
   del user_records.db
   del outputs.db
   ```
3. Run `python video.py` again
4. Re-upload your videos

## Option 3: Requeue Failed Tasks (Automatic)
Run this script to automatically requeue all failed tasks:

```python
python requeue_failed.py
```
