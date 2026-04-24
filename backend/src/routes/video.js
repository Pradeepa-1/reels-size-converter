// ============================================================
//  routes/video.js
//  All /api/video/* endpoints.
//
//  Flow:
//    1. POST /upload   → save file, probe metadata, return jobId + info
//    2. POST /convert  → queue async FFmpeg job, return jobId immediately
//    3. GET  /status/:jobId   → poll for progress (simple JSON)
//    4. GET  /progress/:jobId → Server-Sent Events (real-time progress stream)
//    5. GET  /download/:jobId → stream the finished file to the client
//    6. DELETE /cleanup/:jobId → client-triggered file removal
// ============================================================

const express = require('express');
const path    = require('path');
const fs      = require('fs');

const { upload }                    = require('../middleware/upload');
const { convertToReels, getVideoInfo } = require('../services/videoProcessor');

const router = express.Router();

// ── In-memory job store ───────────────────────────────────────────────────────
//   For a single-server deployment this is fine.
//   For multi-instance or serverless, replace with Redis + Bull/BullMQ.
//
//   Job shape:
//   {
//     status: 'processing' | 'done' | 'error',
//     progress: 0–100,
//     outputFilename: string | undefined,
//     downloadUrl: string | undefined,
//     error: string | undefined,
//     isPaid: boolean,
//     createdAt: number (epoch ms),
//   }
const jobs = new Map();

// ── Helper: check that a job exists and belongs to a valid file ───────────────
function requireJob(jobId, res) {
  const job = jobs.get(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found.  It may have expired.' });
    return null;
  }
  return job;
}

// ─────────────────────────────────────────────────────────────────────────────
//  1.  POST /api/video/upload
//      Receives the multipart video, saves to disk, probes metadata.
//      The upload middleware enforces MIME type + 100 MB size limit.
//      Returns a jobId (= UUID from the saved filename) that the client uses
//      to reference this video in the /convert call.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/upload', upload.single('video'), async (req, res, next) => {
  // Multer errors (LIMIT_FILE_SIZE, bad MIME) reach here via next(err) in
  // the global error handler — we only need to handle the "no file" case.
  if (!req.file) {
    return res.status(400).json({ error: 'No video file uploaded.' });
  }

  try {
    const info = await getVideoInfo(req.file.path);

    // Derive the jobId from the UUID part of the saved filename (strip ext)
    const jobId = path.parse(req.file.filename).name;

    res.json({
      success:      true,
      jobId,
      filename:     req.file.filename,
      originalName: req.file.originalname,
      size:         req.file.size,
      ...info, // width, height, duration, fps, hasAudio, codec, bitrate
    });
  } catch (err) {
    // FFprobe failed — the file is probably corrupt or not a real video
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(422).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
//  2.  POST /api/video/convert
//      Starts the FFmpeg job in the background and returns immediately.
//      The client then polls /status/:jobId or subscribes to /progress/:jobId.
//
//      Body: { filename: string, mode?: 'blur_background' | 'center_crop' }
//      Header: x-user-tier: 'paid' | anything-else (= free)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/convert', async (req, res) => {
  const { filename, mode = 'blur_background' } = req.body;

  // ── Validation ─────────────────────────────────────────────────────────────
  if (!filename) {
    return res.status(400).json({ error: '"filename" is required.' });
  }

  const VALID_MODES = ['blur_background', 'center_crop'];
  if (!VALID_MODES.includes(mode)) {
    return res.status(400).json({
      error: `"mode" must be one of: ${VALID_MODES.join(', ')}.`,
    });
  }

  // Resolve absolute path and make sure the file actually exists.
  // path.basename prevents path-traversal attacks (e.g. filename="../../etc/passwd")
  const safeFilename = path.basename(filename);
  const inputPath    = path.resolve(
    process.env.UPLOAD_DIR || './uploads',
    safeFilename
  );

  if (!fs.existsSync(inputPath)) {
    return res.status(404).json({
      error: 'Uploaded file not found.  Please re-upload before converting.',
    });
  }

  // ── Tier detection ─────────────────────────────────────────────────────────
  //   In production, verify a JWT here instead of trusting a plain header.
  const isPaid = req.headers['x-user-tier'] === 'paid';

  // ── Create the job record ──────────────────────────────────────────────────
  const jobId = path.parse(safeFilename).name;
  jobs.set(jobId, {
    status:    'processing',
    progress:  0,
    isPaid,
    createdAt: Date.now(),
  });

  // ── Respond immediately ────────────────────────────────────────────────────
  //   The client gets the jobId right away and can start polling.
  res.json({ success: true, jobId });

  // ── Run FFmpeg in the background ───────────────────────────────────────────
  convertToReels({
    inputPath,
    mode,
    isPaid,
    onProgress: (percent) => {
      const job = jobs.get(jobId);
      if (job) jobs.set(jobId, { ...job, progress: percent });
    },
  })
    .then(({ outputFilename }) => {
      jobs.set(jobId, {
        status:         'done',
        progress:       100,
        outputFilename,
        downloadUrl:    `/outputs/${outputFilename}`,
        isPaid,
        createdAt:      jobs.get(jobId)?.createdAt ?? Date.now(),
      });

      // Delete the original upload once we have the output
      fs.unlink(inputPath, () => {});
    })
    .catch((err) => {
      console.error(`[Job ${jobId}] Failed:`, err.message);
      jobs.set(jobId, {
        status:    'error',
        error:     err.message,
        progress:  0,
        createdAt: jobs.get(jobId)?.createdAt ?? Date.now(),
      });

      fs.unlink(inputPath, () => {});
    });
});

// ─────────────────────────────────────────────────────────────────────────────
//  3.  GET /api/video/status/:jobId
//      Simple polling endpoint.  Returns the current job state as JSON.
//      The client can hit this every 2–3 seconds if it doesn't want SSE.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/status/:jobId', (req, res) => {
  const job = requireJob(req.params.jobId, res);
  if (!job) return;
  res.json(job);
});

// ─────────────────────────────────────────────────────────────────────────────
//  4.  GET /api/video/progress/:jobId   (Server-Sent Events)
//      Pushes progress updates to the client in real time.
//      The client connects once and receives a stream of JSON lines until
//      the job finishes or errors.
//
//      SSE format:
//        data: {"status":"processing","progress":42}\n\n
// ─────────────────────────────────────────────────────────────────────────────
router.get('/progress/:jobId', (req, res) => {
  const { jobId } = req.params;

  // SSE requires these exact headers
  res.setHeader('Content-Type',  'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection',    'keep-alive');
  res.flushHeaders(); // flush immediately so the client knows it's connected

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  // Poll the in-memory job store every 800 ms and push updates
  const interval = setInterval(() => {
    const job = jobs.get(jobId);

    if (!job) {
      send({ status: 'error', error: 'Job not found or expired.' });
      clearInterval(interval);
      return res.end();
    }

    send(job);

    // Close the stream when the job is terminal
    if (job.status === 'done' || job.status === 'error') {
      clearInterval(interval);
      res.end();
    }
  }, 800);

  // Clean up the interval if the client disconnects early
  req.on('close', () => clearInterval(interval));
});

// ─────────────────────────────────────────────────────────────────────────────
//  5.  GET /api/video/download/:jobId
//      Streams the finished MP4 to the client as a file download.
//      Useful as an alternative to the static /outputs/:filename URL when you
//      want to force a "Save As" dialog and hide the real filename.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/download/:jobId', (req, res) => {
  const job = requireJob(req.params.jobId, res);
  if (!job) return;

  if (job.status !== 'done') {
    return res.status(409).json({
      error: `Job is not ready yet (status: ${job.status}).`,
    });
  }

  const filePath = path.resolve(
    process.env.OUTPUT_DIR || './outputs',
    job.outputFilename
  );

  if (!fs.existsSync(filePath)) {
    return res.status(410).json({
      error: 'Output file has been cleaned up.  Please convert again.',
    });
  }

  // Content-Disposition: attachment triggers a "Save As" download dialog
  res.setHeader('Content-Disposition', `attachment; filename="reels-${req.params.jobId}.mp4"`);
  res.setHeader('Content-Type', 'video/mp4');
  fs.createReadStream(filePath).pipe(res);
});

// ─────────────────────────────────────────────────────────────────────────────
//  6.  DELETE /api/video/cleanup/:jobId
//      Called by the frontend once the user has downloaded their video.
//      Removes the output file and the job record from memory.
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/cleanup/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (job?.outputFilename) {
    const filePath = path.resolve(
      process.env.OUTPUT_DIR || './outputs',
      job.outputFilename
    );
    fs.unlink(filePath, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error(`[Cleanup] Failed to delete ${filePath}:`, err.message);
      }
    });
  }

  jobs.delete(jobId);
  res.json({ success: true, message: 'Job and output file removed.' });
});

module.exports = router;
