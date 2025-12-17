import React, { useState, useRef } from 'react';
import { uploadVideo, FORMAT_PRESETS, FormatConfig } from '../api/api';

type UploadMode = 'single' | 'batch';

const UploadForm: React.FC = () => {
    const [files, setFiles] = useState<File[]>([]);
    const [selectedFormats, setSelectedFormats] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [uploadMode, setUploadMode] = useState<UploadMode>('single');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = event.target.files;
        if (selectedFiles && selectedFiles.length > 0) {
            if (uploadMode === 'single') {
                setFiles([selectedFiles[0]]);
            } else {
                setFiles(Array.from(selectedFiles));
            }
            setError(null);
            setSuccessMessage(null);
        }
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            if (uploadMode === 'single') {
                setFiles([e.dataTransfer.files[0]]);
            } else {
                setFiles(Array.from(e.dataTransfer.files));
            }
            setError(null);
            setSuccessMessage(null);
        }
    };

    const handleFormatToggle = (formatId: string) => {
        setSelectedFormats(prev =>
            prev.includes(formatId)
                ? prev.filter(id => id !== formatId)
                : [...prev, formatId]
        );
    };

    const handleSelectAllFormats = () => {
        if (selectedFormats.length === FORMAT_PRESETS.length) {
            setSelectedFormats([]);
        } else {
            setSelectedFormats(FORMAT_PRESETS.map(f => f.id));
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleUpload = async (event: React.FormEvent) => {
        event.preventDefault();

        if (files.length === 0) {
            setError('Please select at least one video file.');
            return;
        }

        if (selectedFormats.length === 0) {
            setError('Please select at least one output format.');
            return;
        }

        setUploading(true);
        setError(null);
        setSuccessMessage(null);

        const formData = new FormData();

        // Add all files
        files.forEach(file => {
            formData.append('videos', file);
        });

        // Add format configurations
        const formatConfigs = selectedFormats.map(formatId => {
            const preset = FORMAT_PRESETS.find(f => f.id === formatId);
            return preset ? {
                container: preset.container,
                codec: preset.codec,
                resolution: preset.resolution,
                quality: preset.quality
            } : null;
        }).filter(Boolean);

        formData.append('formats', JSON.stringify(formatConfigs));
        formData.append('is_batch', uploadMode === 'batch' ? 'true' : 'false');

        try {
            const response = await uploadVideo(formData);
            const totalTasks = files.length * selectedFormats.length;
            setSuccessMessage(
                `Upload successful! ${files.length} video(s) uploaded with ${selectedFormats.length} format(s) each. Total ${totalTasks} tasks created.`
            );
            setFiles([]);
            setSelectedFormats([]);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (err) {
            setError('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    const handleZoneClick = () => {
        fileInputRef.current?.click();
    };

    const getTotalSize = () => {
        return files.reduce((sum, file) => sum + file.size, 0);
    };

    const totalTasks = files.length * selectedFormats.length;

    // Group formats by container
    const mp4Formats = FORMAT_PRESETS.filter(f => f.container === 'mp4');
    const webmFormats = FORMAT_PRESETS.filter(f => f.container === 'webm');
    const otherFormats = FORMAT_PRESETS.filter(f => f.container !== 'mp4' && f.container !== 'webm');

    return (
        <div className="glass-card upload-form">
            <h2>Upload Video{uploadMode === 'batch' ? 's' : ''}</h2>

            {/* Mode Toggle */}
            <div className="upload-mode-toggle">
                <button
                    type="button"
                    className={`mode-btn ${uploadMode === 'single' ? 'active' : ''}`}
                    onClick={() => {
                        setUploadMode('single');
                        if (files.length > 1) setFiles([files[0]]);
                    }}
                >
                    📹 Single Video
                </button>
                <button
                    type="button"
                    className={`mode-btn ${uploadMode === 'batch' ? 'active' : ''}`}
                    onClick={() => setUploadMode('batch')}
                >
                    📁 Batch Upload
                </button>
            </div>

            <form onSubmit={handleUpload}>
                {/* Upload Zone */}
                <div
                    className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={handleZoneClick}
                >
                    <div className="upload-icon">📹</div>
                    <p className="upload-text">
                        {files.length > 0
                            ? `${files.length} file(s) selected`
                            : `Drag and drop your video${uploadMode === 'batch' ? 's' : ''} here`
                        }
                    </p>
                    <p className="upload-hint">
                        or click to browse (MP4, MOV, AVI, WebM, MKV)
                        {uploadMode === 'batch' && ' - Select multiple files'}
                    </p>
                    <input
                        ref={fileInputRef}
                        type="file"
                        className="file-input"
                        accept=".mp4,.mov,.avi,.webm,.mkv"
                        onChange={handleFileChange}
                        multiple={uploadMode === 'batch'}
                    />
                </div>

                {/* File List */}
                {files.length > 0 && (
                    <div className="file-list">
                        <h4>Selected Files ({files.length})</h4>
                        {files.map((file, index) => (
                            <div key={index} className="file-item">
                                <span className="file-name">
                                    📄 {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                </span>
                                <button
                                    type="button"
                                    className="btn-remove"
                                    onClick={() => removeFile(index)}
                                    title="Remove file"
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                        <div className="file-total">
                            Total: {(getTotalSize() / 1024 / 1024).toFixed(2)} MB
                        </div>
                    </div>
                )}

                {/* Format Selection */}
                <div className="format-selection">
                    <div className="format-header">
                        <h3>Select Output Formats</h3>
                        <button
                            type="button"
                            className="btn-select-all"
                            onClick={handleSelectAllFormats}
                        >
                            {selectedFormats.length === FORMAT_PRESETS.length ? '✓ Deselect All' : 'Select All'}
                        </button>
                    </div>

                    {/* MP4 Formats */}
                    <div className="format-group">
                        <h4 className="format-group-title">📦 MP4 Formats</h4>
                        <div className="format-options">
                            {mp4Formats.map(format => (
                                <div key={format.id} className="format-option">
                                    <input
                                        type="checkbox"
                                        id={format.id}
                                        checked={selectedFormats.includes(format.id)}
                                        onChange={() => handleFormatToggle(format.id)}
                                    />
                                    <label htmlFor={format.id}>{format.label}</label>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* WebM Formats */}
                    <div className="format-group">
                        <h4 className="format-group-title">🌐 WebM Formats</h4>
                        <div className="format-options">
                            {webmFormats.map(format => (
                                <div key={format.id} className="format-option">
                                    <input
                                        type="checkbox"
                                        id={format.id}
                                        checked={selectedFormats.includes(format.id)}
                                        onChange={() => handleFormatToggle(format.id)}
                                    />
                                    <label htmlFor={format.id}>{format.label}</label>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Other Formats */}
                    <div className="format-group">
                        <h4 className="format-group-title">📹 Other Formats</h4>
                        <div className="format-options">
                            {otherFormats.map(format => (
                                <div key={format.id} className="format-option">
                                    <input
                                        type="checkbox"
                                        id={format.id}
                                        checked={selectedFormats.includes(format.id)}
                                        onChange={() => handleFormatToggle(format.id)}
                                    />
                                    <label htmlFor={format.id}>{format.label}</label>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Task Summary */}
                {files.length > 0 && selectedFormats.length > 0 && (
                    <div className="task-summary">
                        <p>
                            📊 <strong>{totalTasks} tasks</strong> will be created
                            ({files.length} video{files.length > 1 ? 's' : ''} × {selectedFormats.length} format{selectedFormats.length > 1 ? 's' : ''})
                        </p>
                    </div>
                )}

                {/* Upload Button */}
                <div className="upload-actions">
                    <button type="submit" className="btn btn-primary" disabled={uploading || files.length === 0 || selectedFormats.length === 0}>
                        {uploading ? (
                            <>
                                <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></span>
                                Uploading...
                            </>
                        ) : (
                            <>🚀 Upload {files.length > 1 ? `${files.length} Videos` : 'Video'}</>
                        )}
                    </button>
                </div>
            </form>

            {error && <div className="message message-error">❌ {error}</div>}
            {successMessage && <div className="message message-success">✅ {successMessage}</div>}
        </div>
    );
};

export default UploadForm;