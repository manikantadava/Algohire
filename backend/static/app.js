const API_BASE = 'http://localhost:5000/api';

let selectedFile = null;
let selectedVariants = [];
let pollInterval = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeUpload();
    initializeVariants();
    loadStats();
    loadTasks();
    startPolling();
});

// Upload functionality
function initializeUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const videoInput = document.getElementById('videoInput');
    const uploadBtn = document.getElementById('uploadBtn');

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    // File input
    videoInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    // Upload button
    uploadBtn.addEventListener('click', uploadVideo);
}

function handleFileSelect(file) {
    if (!file.type.startsWith('video/')) {
        alert('Please select a valid video file');
        return;
    }

    if (file.size > 200 * 1024 * 1024) {
        alert('File size must be less than 200 MB');
        return;
    }

    selectedFile = file;

    // Show file info
    document.getElementById('uploadArea').style.display = 'none';
    document.getElementById('fileInfo').style.display = 'flex';
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileSize').textContent = formatFileSize(file.size);

    // Enable upload button if variants selected
    updateUploadButton();
}

function removeFile() {
    selectedFile = null;
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('fileInfo').style.display = 'none';
    document.getElementById('videoInput').value = '';
    updateUploadButton();
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// Variants selection
function initializeVariants() {
    const variantCards = document.querySelectorAll('.variant-card');

    variantCards.forEach(card => {
        card.addEventListener('click', () => {
            card.classList.toggle('selected');

            const format = card.dataset.format;
            const resolution = card.dataset.resolution;
            const variant = { format, resolution };

            const index = selectedVariants.findIndex(v =>
                v.format === format && v.resolution === resolution
            );

            if (index > -1) {
                selectedVariants.splice(index, 1);
            } else {
                selectedVariants.push(variant);
            }

            updateUploadButton();
        });
    });
}

function updateUploadButton() {
    const uploadBtn = document.getElementById('uploadBtn');
    uploadBtn.disabled = !selectedFile || selectedVariants.length === 0;
}

// Upload video
async function uploadVideo() {
    if (!selectedFile || selectedVariants.length === 0) return;

    const formData = new FormData();
    formData.append('video', selectedFile);
    formData.append('username', document.getElementById('username').value || 'anonymous');
    formData.append('variants', JSON.stringify(selectedVariants));

    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    const uploadBtn = document.getElementById('uploadBtn');

    try {
        uploadBtn.disabled = true;
        progressBar.style.display = 'block';
        progressFill.style.width = '0%';

        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percent = (e.loaded / e.total) * 100;
                progressFill.style.width = percent + '%';
                progressText.textContent = `Uploading... ${percent.toFixed(0)}%`;
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status === 201) {
                progressText.textContent = 'Upload complete! Processing...';
                progressFill.style.width = '100%';

                setTimeout(() => {
                    resetUploadForm();
                    loadTasks();
                    loadStats();
                }, 2000);
            } else {
                alert('Upload failed: ' + xhr.responseText);
                resetUploadForm();
            }
        });

        xhr.addEventListener('error', () => {
            alert('Upload failed. Please try again.');
            resetUploadForm();
        });

        xhr.open('POST', `${API_BASE}/upload`);
        xhr.send(formData);

    } catch (error) {
        console.error('Upload error:', error);
        alert('Upload failed: ' + error.message);
        resetUploadForm();
    }
}

function resetUploadForm() {
    selectedFile = null;
    selectedVariants = [];
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('fileInfo').style.display = 'none';
    document.getElementById('videoInput').value = '';
    document.getElementById('username').value = '';
    document.getElementById('progressBar').style.display = 'none';
    document.getElementById('uploadBtn').disabled = false;

    document.querySelectorAll('.variant-card').forEach(card => {
        card.classList.remove('selected');
    });
}

// Load stats
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`);
        const stats = await response.json();

        document.getElementById('totalVideos').textContent = stats.total_videos;
        document.getElementById('processing').textContent = stats.processing;
        document.getElementById('completed').textContent = stats.completed;
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

// Load tasks
async function loadTasks() {
    try {
        const response = await fetch(`${API_BASE}/tasks`);
        const tasks = await response.json();

        const container = document.getElementById('tasksContainer');

        if (tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📂</div>
                    <p>No tasks yet. Upload a video to get started!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = tasks.map(task => createTaskCard(task)).join('');

    } catch (error) {
        console.error('Failed to load tasks:', error);
    }
}

function createTaskCard(task) {
    const statusClass = task.state.toLowerCase();
    const canDownload = task.state === 'COMPLETED';

    return `
        <div class="task-card">
            <div class="task-header">
                <div class="task-title">Task ${task.id.substring(0, 8)}...</div>
                <div class="task-status ${statusClass}">${task.state}</div>
            </div>
            
            <div class="task-details">
                <div class="task-detail">
                    <div class="task-detail-label">Format</div>
                    <div class="task-detail-value">${task.output_format.toUpperCase()}</div>
                </div>
                <div class="task-detail">
                    <div class="task-detail-label">Resolution</div>
                    <div class="task-detail-value">${task.resolution}</div>
                </div>
                <div class="task-detail">
                    <div class="task-detail-label">Created</div>
                    <div class="task-detail-value">${formatDate(task.created_at)}</div>
                </div>
                ${task.completed_at ? `
                <div class="task-detail">
                    <div class="task-detail-label">Completed</div>
                    <div class="task-detail-value">${formatDate(task.completed_at)}</div>
                </div>
                ` : ''}
            </div>
            
            ${canDownload ? `
                <div class="task-actions">
                    <button class="download-btn" onclick="downloadTask('${task.id}')">
                        📥 Download Video
                    </button>
                </div>
            ` : ''}
            
            ${task.state === 'FAILED' ? `
                <div class="error-message">
                    ❌ ${task.error_message || 'Processing failed'}
                </div>
            ` : ''}
        </div>
    `;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
}

async function downloadTask(taskId) {
    try {
        window.location.href = `${API_BASE}/download/${taskId}`;
    } catch (error) {
        console.error('Download failed:', error);
        alert('Download failed. Please try again.');
    }
}

// Polling for updates
function startPolling() {
    pollInterval = setInterval(() => {
        loadTasks();
        loadStats();
    }, 3000); // Poll every 3 seconds
}

function stopPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
    }
}

// Cleanup on page unload
window.addEventListener('beforeunload', stopPolling);
