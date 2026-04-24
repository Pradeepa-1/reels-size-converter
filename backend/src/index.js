// ============================================================
//  index.js — Entry point for the Reels Converter backend
//  Wires together Express, middleware, routes, and cleanup job
// ============================================================

require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
const rateLimit = require('express-rate-limit');

const videoRoutes       = require('./routes/video');
const { cleanupOldFiles } = require('./utils/cleanup');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── 1. Ensure upload / output directories exist on startup ──────────────────
//    These folders are created if they don't already exist so that Multer and
//    FFmpeg never crash with "ENOENT: no such file or directory".
const uploadDir = process.env.UPLOAD_DIR || './uploads';
const outputDir = process.env.OUTPUT_DIR || './outputs';

[uploadDir, outputDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── 2. CORS ──────────────────────────────────────────────────────────────────
//    Only the frontend origin (configured via env) is allowed to call this API.
//    Browsers block cross-origin requests that don't match, so this prevents
//    random third-party sites from uploading or downloading via the API.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-user-tier'],
  })
);

// ── 3. Body parsers ──────────────────────────────────────────────────────────
//    express.json()       → parses application/json bodies (used by /convert)
//    express.urlencoded() → parses form bodies (not strictly needed here but
//                           keeps the server flexible)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── 4. Rate limiting ─────────────────────────────────────────────────────────
//    Caps every IP at 20 API requests per 15-minute window.
//    Prevents abuse / runaway FFmpeg processes from a single user.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ── 5. Static file serving for processed videos ──────────────────────────────
//    Converted MP4s are written to OUTPUT_DIR; we expose that folder under
//    /outputs so the frontend can stream or download them directly without
//    needing a dedicated "download" endpoint that buffers the file in memory.
app.use('/outputs', express.static(path.resolve(outputDir)));

// ── 6. API Routes ────────────────────────────────────────────────────────────
app.use('/api/video', videoRoutes);

// Health-check — used by Docker / load-balancers to know the server is up
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 7. Scheduled cleanup job ─────────────────────────────────────────────────
//    Runs every hour and deletes any upload/output files older than 2 hours.
//    Keeps disk usage bounded without a separate cron daemon.
setInterval(
  () => cleanupOldFiles(uploadDir, outputDir),
  60 * 60 * 1000
);

// ── 8. Global error handler ──────────────────────────────────────────────────
//    Express calls this 4-argument middleware whenever next(err) is called or
//    an async route rejects.  Keeps all error responses in a single JSON shape.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);

  // Multer throws its own error object with a specific code
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: `File too large. Maximum allowed size is ${process.env.MAX_FILE_SIZE_MB || 100} MB.`,
    });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// ── 9. Start server ──────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🎬  Reels Converter backend  →  http://localhost:${PORT}`);
  console.log(`    Upload dir : ${path.resolve(uploadDir)}`);
  console.log(`    Output dir : ${path.resolve(outputDir)}`);
});

module.exports = app; // exported for testing
