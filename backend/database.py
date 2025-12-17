import sqlite3
import os
from datetime import datetime
from typing import Optional, List, Dict, Any

class Database:
    def __init__(self, user_db_path='user_records.db', output_db_path='outputs.db'):
        self.user_db_path = user_db_path
        self.output_db_path = output_db_path
        self.init_databases()
    
    def init_databases(self):
        """Initialize both SQLite databases with required tables"""
        # User records database
        conn = sqlite3.connect(self.user_db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS videos (
                id TEXT PRIMARY KEY,
                user_id INTEGER,
                filename TEXT NOT NULL,
                original_name TEXT NOT NULL,
                file_size INTEGER,
                upload_path TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        ''')
        
        conn.commit()
        conn.close()
        
        # Outputs database
        conn = sqlite3.connect(self.output_db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS tasks (
                id TEXT PRIMARY KEY,
                video_id TEXT NOT NULL,
                output_format TEXT NOT NULL,
                resolution TEXT,
                state TEXT DEFAULT 'QUEUED',
                output_path TEXT,
                error_message TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                started_at TIMESTAMP,
                completed_at TIMESTAMP
            )
        ''')
        
        conn.commit()
        conn.close()
    
    # User operations
    def create_user(self, username: str) -> Optional[int]:
        """Create a new user or return existing user ID"""
        conn = sqlite3.connect(self.user_db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute('INSERT INTO users (username) VALUES (?)', (username,))
            conn.commit()
            user_id = cursor.lastrowid
        except sqlite3.IntegrityError:
            cursor.execute('SELECT id FROM users WHERE username = ?', (username,))
            user_id = cursor.fetchone()[0]
        finally:
            conn.close()
        
        return user_id
    
    # Video operations
    def create_video(self, video_id: str, user_id: int, filename: str, 
                     original_name: str, file_size: int, upload_path: str) -> str:
        """Create a new video record"""
        conn = sqlite3.connect(self.user_db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO videos (id, user_id, filename, original_name, file_size, upload_path)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (video_id, user_id, filename, original_name, file_size, upload_path))
        
        conn.commit()
        conn.close()
        return video_id
    
    def get_video(self, video_id: str) -> Optional[Dict[str, Any]]:
        """Get video by ID"""
        conn = sqlite3.connect(self.user_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM videos WHERE id = ?', (video_id,))
        row = cursor.fetchone()
        conn.close()
        
        return dict(row) if row else None
    
    def get_all_videos(self) -> List[Dict[str, Any]]:
        """Get all videos"""
        conn = sqlite3.connect(self.user_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM videos ORDER BY created_at DESC')
        rows = cursor.fetchall()
        conn.close()
        
        return [dict(row) for row in rows]
    
    # Task operations
    def create_task(self, task_id: str, video_id: str, output_format: str, 
                    resolution: str = '720p') -> str:
        """Create a new processing task"""
        conn = sqlite3.connect(self.output_db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO tasks (id, video_id, output_format, resolution, state)
            VALUES (?, ?, ?, ?, 'QUEUED')
        ''', (task_id, video_id, output_format, resolution))
        
        conn.commit()
        conn.close()
        return task_id
    
    def update_task_state(self, task_id: str, state: str, 
                          output_path: Optional[str] = None,
                          error_message: Optional[str] = None):
        """Update task state and related fields"""
        conn = sqlite3.connect(self.output_db_path)
        cursor = conn.cursor()
        
        updates = ['state = ?']
        params = [state]
        
        if state == 'PROCESSING':
            updates.append('started_at = ?')
            params.append(datetime.now().isoformat())
        elif state in ['COMPLETED', 'FAILED']:
            updates.append('completed_at = ?')
            params.append(datetime.now().isoformat())
        
        if output_path:
            updates.append('output_path = ?')
            params.append(output_path)
        
        if error_message:
            updates.append('error_message = ?')
            params.append(error_message)
        
        params.append(task_id)
        
        cursor.execute(f'''
            UPDATE tasks SET {', '.join(updates)} WHERE id = ?
        ''', params)
        
        conn.commit()
        conn.close()
    
    def get_task(self, task_id: str) -> Optional[Dict[str, Any]]:
        """Get task by ID"""
        conn = sqlite3.connect(self.output_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM tasks WHERE id = ?', (task_id,))
        row = cursor.fetchone()
        conn.close()
        
        return dict(row) if row else None
    
    def get_tasks_by_video(self, video_id: str) -> List[Dict[str, Any]]:
        """Get all tasks for a video"""
        conn = sqlite3.connect(self.output_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM tasks WHERE video_id = ? ORDER BY created_at DESC', 
                      (video_id,))
        rows = cursor.fetchall()
        conn.close()
        
        return [dict(row) for row in rows]
    
    def get_all_tasks(self) -> List[Dict[str, Any]]:
        """Get all tasks"""
        conn = sqlite3.connect(self.output_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM tasks ORDER BY created_at DESC')
        rows = cursor.fetchall()
        conn.close()
        
        return [dict(row) for row in rows]
    
    def get_queued_tasks(self) -> List[Dict[str, Any]]:
        """Get all queued tasks"""
        conn = sqlite3.connect(self.output_db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('SELECT * FROM tasks WHERE state = "QUEUED" ORDER BY created_at ASC')
        rows = cursor.fetchall()
        conn.close()
        
        return [dict(row) for row in rows]
