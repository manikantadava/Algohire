INSERT INTO videos (id, filename, created_at) VALUES
  (1, 'sample_video_1.mp4', NOW()),
  (2, 'sample_video_2.mov', NOW()),
  (3, 'sample_video_3.webm', NOW());

INSERT INTO tasks (id, video_id, output_format, profile, state, created_at, updated_at) VALUES
  (1, 1, 'MP4', 'P1', 'QUEUED', NOW(), NOW()),
  (2, 1, 'WebM', 'P2', 'QUEUED', NOW(), NOW()),
  (3, 2, 'MP4', 'P3', 'QUEUED', NOW(), NOW()),
  (4, 3, 'WebM', 'P1', 'QUEUED', NOW(), NOW());