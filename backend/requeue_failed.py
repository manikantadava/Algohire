import sqlite3
from database import Database

def requeue_failed_tasks():
    """Requeue all failed tasks to QUEUED state"""
    db = Database()
    
    # Get all failed tasks
    conn = sqlite3.connect('outputs.db')
    cursor = conn.cursor()
    
    cursor.execute("SELECT id FROM tasks WHERE state = 'FAILED'")
    failed_tasks = cursor.fetchall()
    
    if not failed_tasks:
        print("✅ No failed tasks found!")
        return
    
    print(f"Found {len(failed_tasks)} failed tasks")
    
    # Reset them to QUEUED
    for task_id_tuple in failed_tasks:
        task_id = task_id_tuple[0]
        cursor.execute("""
            UPDATE tasks 
            SET state = 'QUEUED', 
                error_message = NULL,
                started_at = NULL,
                completed_at = NULL
            WHERE id = ?
        """, (task_id,))
        print(f"✓ Requeued task {task_id[:8]}...")
    
    conn.commit()
    conn.close()
    
    print(f"\n✅ Successfully requeued {len(failed_tasks)} tasks!")
    print("Restart the server with 'python video.py' to process them.")

if __name__ == "__main__":
    print("=" * 60)
    print("🔄 Requeuing Failed Tasks")
    print("=" * 60)
    requeue_failed_tasks()
