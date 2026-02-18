CREATE DATABASE IF NOT EXISTS live_video_db;

USE live_video_db;

CREATE TABLE IF NOT EXISTS sliced_videos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  duration INT,
  file_path VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
select * from sliced_videos 