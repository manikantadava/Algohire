import React, { useEffect, useState } from 'react';
import { fetchVideos, getTasksByVideoId, Video, Task } from '../api/api';
import TaskItem from './TaskItem';

interface VideoWithTasks extends Video {
    tasks?: Task[];
}

const VideoList: React.FC = () => {
    const [videos, setVideos] = useState<VideoWithTasks[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadVideos = async () => {
            try {
                const videoData = await fetchVideos();

                // Fetch tasks for each video
                const videosWithTasks = await Promise.all(
                    videoData.map(async (video) => {
                        try {
                            const tasks = await getTasksByVideoId(video.id);
                            return { ...video, tasks };
                        } catch {
                            return { ...video, tasks: [] };
                        }
                    })
                );

                setVideos(videosWithTasks);
            } catch (err) {
                setError('Failed to load videos');
            } finally {
                setLoading(false);
            }
        };

        loadVideos();

        // Refresh every 5 seconds
        const interval = setInterval(loadVideos, 5000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="glass-card loading">
                <div className="spinner"></div>
                <p>Loading videos...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="glass-card message message-error">
                ❌ {error}
            </div>
        );
    }

    if (videos.length === 0) {
        return (
            <div className="glass-card empty-state">
                <div className="empty-state-icon">📹</div>
                <p>No videos uploaded yet. Upload your first video above!</p>
            </div>
        );
    }

    return (
        <div className="video-list">
            <h2>Your Videos</h2>
            <ul className="video-grid">
                {videos.map((video) => (
                    <li key={video.id} className="video-item">
                        <div className="video-item-header">
                            <h3 className="video-title">{video.original_name}</h3>
                        </div>
                        <div className="video-meta">
                            <span>📁 {(video.file_size / 1024 / 1024).toFixed(2)} MB</span>
                            <span>📅 {new Date(video.uploaded_at).toLocaleString()}</span>
                        </div>
                        {video.tasks && video.tasks.length > 0 && (
                            <div className="video-tasks">
                                <h4>Processing Tasks</h4>
                                <ul className="task-list">
                                    {video.tasks.map((task) => (
                                        <TaskItem key={task.id} task={task} />
                                    ))}
                                </ul>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default VideoList;