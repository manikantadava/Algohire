import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';

// Types
export interface Video {
    id: string;
    filename: string;
    original_name: string;
    file_size: number;
    upload_path: string;
    uploaded_at: string;
    batch_id?: string;
}

export interface Task {
    id: string;
    video_id: string;
    state: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    output_format: string;
    resolution: string;
    output_path?: string;
    created_at: string;
    started_at?: string;
    completed_at?: string;
    error_message?: string;
    quality?: string;
    codec?: string;
    batch_id?: string;
}

export type Resolution = '360p' | '480p' | '720p' | '1080p' | '4k';
export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export type Codec = 'h264' | 'h265' | 'vp8' | 'vp9' | 'av1';
export type Container = 'mp4' | 'webm' | 'avi' | 'mkv';

export interface FormatConfig {
    id: string;
    container: Container;
    codec: Codec;
    resolution: Resolution;
    quality: Quality;
    label: string;
}

export interface BatchUpload {
    id: string;
    user_id: string;
    total_videos: number;
    total_tasks: number;
    created_at: string;
    completed_tasks: number;
}

export const FORMAT_PRESETS: FormatConfig[] = [
    // MP4 Variants
    { id: 'mp4-h264-720p-medium', container: 'mp4', codec: 'h264', resolution: '720p', quality: 'medium', label: 'MP4 H.264 (720p Medium)' },
    { id: 'mp4-h264-1080p-high', container: 'mp4', codec: 'h264', resolution: '1080p', quality: 'high', label: 'MP4 H.264 (1080p High)' },
    { id: 'mp4-h265-720p-medium', container: 'mp4', codec: 'h265', resolution: '720p', quality: 'medium', label: 'MP4 H.265 (720p Medium)' },
    { id: 'mp4-h265-1080p-high', container: 'mp4', codec: 'h265', resolution: '1080p', quality: 'high', label: 'MP4 H.265 (1080p High)' },
    { id: 'mp4-h265-4k-ultra', container: 'mp4', codec: 'h265', resolution: '4k', quality: 'ultra', label: 'MP4 H.265 (4K Ultra)' },

    // WebM Variants
    { id: 'webm-vp9-720p-medium', container: 'webm', codec: 'vp9', resolution: '720p', quality: 'medium', label: 'WebM VP9 (720p Medium)' },
    { id: 'webm-vp9-1080p-high', container: 'webm', codec: 'vp9', resolution: '1080p', quality: 'high', label: 'WebM VP9 (1080p High)' },
    { id: 'webm-av1-720p-medium', container: 'webm', codec: 'av1', resolution: '720p', quality: 'medium', label: 'WebM AV1 (720p Medium)' },
    { id: 'webm-av1-1080p-high', container: 'webm', codec: 'av1', resolution: '1080p', quality: 'high', label: 'WebM AV1 (1080p High)' },

    // Other Formats
    { id: 'avi-h264-720p-high', container: 'avi', codec: 'h264', resolution: '720p', quality: 'high', label: 'AVI H.264 (720p High)' },
    { id: 'mkv-h265-1080p-ultra', container: 'mkv', codec: 'h265', resolution: '1080p', quality: 'ultra', label: 'MKV H.265 (1080p Ultra)' },
    { id: 'mkv-h265-4k-ultra', container: 'mkv', codec: 'h265', resolution: '4k', quality: 'ultra', label: 'MKV H.265 (4K Ultra)' },
];

export const uploadVideo = async (formData: FormData) => {
    const response = await axios.post(`${API_BASE_URL}/api/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const fetchVideos = async (): Promise<Video[]> => {
    const response = await axios.get(`${API_BASE_URL}/api/videos`);
    return response.data;
};

export const getVideos = async (): Promise<Video[]> => {
    return fetchVideos();
};

export const getTasksByVideoId = async (videoId: string): Promise<Task[]> => {
    const response = await axios.get(`${API_BASE_URL}/api/videos/${videoId}/tasks`);
    return response.data;
};

export const downloadTaskOutput = async (taskId: string) => {
    const response = await axios.get(`${API_BASE_URL}/api/download/${taskId}`, {
        responseType: 'blob',
    });
    return response.data;
};

export const getBatchStatus = async (batchId: string): Promise<BatchUpload> => {
    const response = await axios.get(`${API_BASE_URL}/api/batch/${batchId}`);
    return response.data;
};