import React from 'react';
import { Task, downloadTaskOutput } from '../api/api';

interface TaskItemProps {
    task: Task;
}

const TaskItem: React.FC<TaskItemProps> = ({ task }) => {
    const handleDownload = async () => {
        try {
            const blob = await downloadTaskOutput(task.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${task.output_format}_${task.resolution}_${task.id}.${task.output_format}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            alert('Failed to download file');
        }
    };

    const getStatusBadge = () => {
        const statusClasses = {
            QUEUED: 'status-badge status-queued',
            PROCESSING: 'status-badge status-processing',
            COMPLETED: 'status-badge status-completed',
            FAILED: 'status-badge status-failed',
        };

        return (
            <span className={statusClasses[task.state]}>
                {task.state}
            </span>
        );
    };

    return (
        <li className="task-item">
            <div className="task-header">
                <span className="task-format">
                    {task.output_format.toUpperCase()} • {task.resolution}
                </span>
                {getStatusBadge()}
            </div>
            <div className="task-info">
                Created: {new Date(task.created_at).toLocaleString()}
            </div>
            {task.error_message && (
                <div className="message message-error" style={{ marginTop: '0.5rem', padding: '0.5rem' }}>
                    {task.error_message}
                </div>
            )}
            {task.state === 'COMPLETED' && (
                <div className="task-actions">
                    <button onClick={handleDownload} className="btn btn-sm btn-download">
                        ⬇️ Download
                    </button>
                </div>
            )}
        </li>
    );
};

export default TaskItem;