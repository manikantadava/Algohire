import React from 'react';

interface VideoItemProps {
    video: {
        id: string;
        title: string;
        uploadDate: string;
        tasks: Array<{
            id: string;
            state: string;
            error?: string;
        }>;
    };
}

const VideoItem: React.FC<VideoItemProps> = ({ video }) => {
    return (
        <div className="video-item">
            <h3>{video.title}</h3>
            <p>Uploaded on: {new Date(video.uploadDate).toLocaleDateString()}</p>
            <h4>Tasks:</h4>
            <ul>
                {video.tasks.map(task => (
                    <li key={task.id}>
                        Task ID: {task.id} - Status: {task.state}
                        {task.error && <span> (Error: {task.error})</span>}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default VideoItem;