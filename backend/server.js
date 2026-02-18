const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const db = require("./db"); // Make sure database.js is present

const app = express();
app.use(cors());
app.use(express.json());

// ---------- PATHS ----------
const VIDEO_DIR = path.join(__dirname, "videos");
const YTDLP_PATH = path.join(__dirname, "yt-dlp.exe");   // yt-dlp.exe in backend
const FFMPEG_PATH = path.join(__dirname, "ffmpeg.exe"); // ffmpeg.exe in backend

if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR);

// ---------- IN-MEMORY SESSIONS ----------
let recordingSessions = {}; 
// { sessionId: { youtubeUrl, startTime (Date.now()) } }

// ---------- HELPER: Get YouTube Stream URL ----------
function getStreamUrl(youtubeUrl) {
  return new Promise((resolve, reject) => {
    const cmd = `"${YTDLP_PATH}" -g "${youtubeUrl}"`;
    exec(cmd, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      if (!stdout) return reject(new Error("yt-dlp returned empty output"));
      resolve(stdout.split("\n")[0].trim());
    });
  });
}

// ---------- START RECORDING ----------
app.post("/start", (req, res) => {
  const { youtubeUrl } = req.body;
  if (!youtubeUrl) return res.status(400).json({ error: "YouTube URL required" });

  const sessionId = Date.now().toString(); // simple unique ID
  recordingSessions[sessionId] = { youtubeUrl, startTime: Date.now() };

  res.json({ sessionId, message: "Recording started" });
});

// ---------- STOP RECORDING & SLICE ----------
app.post("/stop", async (req, res) => {
  const { sessionId } = req.body;
  const session = recordingSessions[sessionId];
  if (!session) return res.status(400).json({ error: "Invalid session ID" });

  const { youtubeUrl, startTime } = session;
  const stopTime = Date.now();
  const sliceDuration = Math.floor((stopTime - startTime) / 1000); // seconds

  try {
    // get real stream
    const realStreamUrl = await getStreamUrl(youtubeUrl);
    const filename = `slice_${Date.now()}.mp4`;
    const outputPath = path.join(VIDEO_DIR, filename);

    const ffmpegCmd = `"${FFMPEG_PATH}" -y -i "${realStreamUrl}" -t ${sliceDuration} -c:v libx264 -c:a aac -ar 44100 -ac 2 "${outputPath}"`;

    exec(ffmpegCmd, (err) => {
      if (err) return res.status(500).json({ error: "FFmpeg failed" });

      // Insert into database
      db.query(
        "INSERT INTO sliced_videos (start_time, duration, file_path) VALUES (?, ?, ?)",
        [0, sliceDuration, filename],
        (dbErr) => {
          if (dbErr) return res.status(500).json({ error: "Database error" });

          // Clean up session
          delete recordingSessions[sessionId];

          // Send slice duration to frontend
          res.json({
            message: "Video sliced and saved in database",
            sliceDuration,
          });
        }
      );
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ---------- GET ALL VIDEOS ----------
app.get("/videos", (req, res) => {
  db.query("SELECT id, duration, file_path FROM sliced_videos ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    res.json(results);
  });
});

// ---------- START SERVER ----------
app.listen(5000, () => console.log("Backend running at http://localhost:5000"));