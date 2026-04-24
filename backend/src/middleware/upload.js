// ============================================================
//  middleware/upload.js
//  Configures Multer for disk-based video uploads.
//
//  Responsibilities:
//    • Store each upload to disk with a collision-proof UUID filename
//    • Reject non-video MIME types before any bytes hit the disk
//    • Enforce the 100 MB file-size hard limit
// ============================================================

const multer = require('multer');
const path   = require('path');
const { v4: uuidv4 } = require('uuid');

// ── Allowed MIME types ────────────────────────────────────────────────────────
//   We check the MIME type reported by the client AND later probe the file
//   with FFmpeg so a renamed .exe won't slip through even if the browser
//   lies about its MIME type.
const ALLOWED_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',      // .mov
  'video/x-msvideo',      // .avi
  'video/webm',
  'video/x-matroska',     // .mkv
  'video/mpeg',
  'video/3gpp',
  'video/x-flv',
]);

// ── File-size cap ─────────────────────────────────────────────────────────────
//   Read from env so it can be overridden in Docker/production without a
//   code change.  Defaults to 100 MB as per project requirements.
const MAX_SIZE_MB   = parseInt(process.env.MAX_FILE_SIZE_MB || '100', 10);
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

// ── Disk storage strategy ─────────────────────────────────────────────────────
//   Using diskStorage (rather than memoryStorage) means the file is streamed
//   directly to disk — the server never holds the entire upload in RAM, which
//   matters for large video files.
const storage = multer.diskStorage({
  // Where to save the file
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    cb(null, uploadDir);
  },

  // Rename the file to a UUID so:
  //   • Two users uploading "video.mp4" never collide
  //   • The original filename (which may contain special characters) is never
  //     used in a filesystem path
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    cb(null, `${uuidv4()}${ext}`);
  },
});

// ── MIME-type filter ──────────────────────────────────────────────────────────
//   Called before any data is written.  Passing an Error to cb rejects the
//   upload and triggers the global error handler in index.js.
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      Object.assign(
        new Error(
          `Unsupported file type "${file.mimetype}". ` +
          'Please upload a video file (mp4, mov, avi, webm, mkv, mpeg).'
        ),
        { status: 415 } // 415 Unsupported Media Type
      )
    );
  }
};

// ── Multer instance ───────────────────────────────────────────────────────────
//   This is the middleware that routes import and attach to their handlers.
//   limits.fileSize causes Multer to emit a LIMIT_FILE_SIZE error, which the
//   global error handler in index.js translates to a 413 response.
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_SIZE_BYTES,
    files: 1, // only one file per request
  },
});

module.exports = { upload, MAX_SIZE_MB };
