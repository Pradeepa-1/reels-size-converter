const ffmpeg = require('fluent-ffmpeg');
const path   = require('path');
const fs     = require('fs');
const { v4: uuidv4 } = require('uuid');

const OUTPUT_DIR = 'C:/Users/ELCOT/Downloads/reels-full/reels-full/backend/outputs';

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function probeVideo(inputPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) return reject(new Error(`Failed to probe video: ${err.message}`));
      resolve(metadata);
    });
  });
}

async function getVideoInfo(inputPath) {
  const metadata    = await probeVideo(inputPath);
  const videoStream = metadata.streams.find((s) => s.codec_type === 'video');
  const audioStream = metadata.streams.find((s) => s.codec_type === 'audio');

  if (!videoStream) throw new Error('No video stream found in file.');

  const fpsRaw = videoStream.r_frame_rate || '30/1';
  const [num, den] = fpsRaw.split('/').map(Number);
  const fps = den ? num / den : 30;

  return {
    width:    videoStream.width,
    height:   videoStream.height,
    duration: parseFloat(metadata.format.duration || 0),
    fps:      Math.round(fps * 100) / 100,
    hasAudio: !!audioStream,
    codec:    videoStream.codec_name,
    bitrate:  parseInt(metadata.format.bit_rate || 0, 10),
  };
}

function buildFilterComplex({ mode, outputWidth, outputHeight }) {
  if (mode === 'center_crop') {
    return (
      `[0:v]crop=ih*9/16:ih:(iw-ih*9/16)/2:0,` +
      `scale=${outputWidth}:${outputHeight}` +
      `[outv]`
    );
  }

  // blur_background (default)
  return (
    `[0:v]scale=${outputWidth}:${outputHeight}:force_original_aspect_ratio=increase,` +
    `crop=${outputWidth}:${outputHeight},` +
    `boxblur=20:5[bg];` +
    `[0:v]scale=${outputWidth}:${outputHeight}:force_original_aspect_ratio=decrease[fg];` +
    `[bg][fg]overlay=(W-w)/2:(H-h)/2[outv]`
  );
}

async function convertToReels({
  inputPath,
  mode       = 'blur_background',
  isPaid     = false,
  onProgress = null,
}) {
  if (!fs.existsSync(inputPath)) {
    throw new Error('Input file not found. Please re-upload the video.');
  }

  const info = await getVideoInfo(inputPath);

  const outputHeight   = isPaid ? 1080 : 720;
  const rawWidth       = (outputHeight * 9) / 16;
  const outputWidth    = rawWidth % 2 === 0 ? rawWidth : rawWidth + 1;
  const outputFilename = `${uuidv4()}.mp4`;

  // Forward slashes — FFmpeg on Windows cannot handle backslashes
  const outputPath = OUTPUT_DIR + '/' + outputFilename;
  const inputSafe  = inputPath.replace(/\\/g, '/');

  const filterComplex = buildFilterComplex({ mode, outputWidth, outputHeight });
  const videoBitrate  = isPaid ? '4000k' : '2000k';

  return new Promise((resolve, reject) => {
    ffmpeg(inputSafe)
      .outputOptions([
        // Video filter
        '-filter_complex', filterComplex,
        '-map', '[outv]',
        // Include audio stream if present (? = optional, won't fail if missing)
        '-map', '0:a?',
        // Codec settings
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-b:v', videoBitrate,
        '-maxrate', videoBitrate,
        '-bufsize', `${parseInt(videoBitrate, 10) * 2}k`,
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
        '-pix_fmt', 'yuv420p',
      ])
      .output(outputPath)
      .on('start', (cmd) => console.log('[FFmpeg] Start:', cmd))
      .on('progress', (progress) => {
        if (onProgress && progress.percent != null) {
          onProgress(Math.min(Math.round(progress.percent), 99));
        }
      })
      .on('end', () => {
        console.log(`[FFmpeg] Done → ${outputFilename}`);
        resolve({ outputPath, outputFilename, info });
      })
      .on('error', (err, _stdout, stderr) => {
        console.error('[FFmpeg] Error:', err.message);
        console.error('[FFmpeg] stderr:', stderr);
        if (fs.existsSync(outputPath)) fs.unlink(outputPath, () => {});
        reject(new Error(`FFmpeg processing failed: ${err.message}`));
      })
      .run();
  });
}

module.exports = { convertToReels, getVideoInfo };