# ReelsCvt — 16:9 → 9:16 Video Converter

Convert landscape videos to vertical Reels format using FFmpeg blur-background or center-crop.

## Stack

| Layer    | Tech                        |
|----------|-----------------------------|
| Backend  | Node.js · Express · FFmpeg  |
| Frontend | Next.js 14 · Tailwind CSS   |
| Deploy   | Docker + docker-compose     |

---

## Quick Start (Local — no Docker)

### 1. Backend

```bash
cd backend
cp .env.example .env        # edit if needed
npm install
npm run dev                  # runs on http://localhost:5000
```

> FFmpeg must be installed on your machine:
> - macOS: `brew install ffmpeg`
> - Ubuntu: `sudo apt install ffmpeg`
> - Windows: download from https://ffmpeg.org/download.html

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev                   # runs on http://localhost:3000
```

Open http://localhost:3000 in your browser.

---

## Quick Start (Docker)

```bash
# From project root
docker-compose up --build
```

- Frontend → http://localhost:3000
- Backend  → http://localhost:5000

---

## Project Structure

```
reels-full/
├── docker-compose.yml
│
├── backend/
│   ├── src/
│   │   ├── index.js                  ← Express server entry
│   │   ├── middleware/upload.js      ← Multer (100 MB limit, MIME check)
│   │   ├── routes/video.js           ← All /api/video/* endpoints
│   │   ├── services/videoProcessor.js← FFmpeg blur/crop logic
│   │   └── utils/cleanup.js          ← Auto-delete old files
│   ├── uploads/                      ← Temp upload dir (auto-created)
│   ├── outputs/                      ← Processed video dir (auto-created)
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── layout.js             ← Root layout + metadata
    │   │   ├── page.js               ← Main page + state machine
    │   │   └── globals.css           ← Tailwind + custom animations
    │   ├── components/
    │   │   ├── DropZone.js           ← Drag-and-drop file input
    │   │   ├── ModeSelector.js       ← blur_background / center_crop toggle
    │   │   ├── ProgressBar.js        ← Animated conversion progress
    │   │   └── VideoPreview.js       ← 9:16 preview + download button
    │   └── lib/
    │       └── api.js                ← fetch/XHR/SSE API helpers
    ├── package.json
    ├── next.config.js
    ├── tailwind.config.js
    ├── .env.example
    └── Dockerfile
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/video/upload` | Upload video, returns jobId + metadata |
| POST | `/api/video/convert` | Start FFmpeg conversion (async) |
| GET | `/api/video/status/:jobId` | Poll conversion progress |
| GET | `/api/video/progress/:jobId` | SSE real-time progress stream |
| GET | `/api/video/download/:jobId` | Force-download finished MP4 |
| DELETE | `/api/video/cleanup/:jobId` | Delete output after download |
| GET | `/api/health` | Server health check |

---

## Environment Variables

### Backend (.env)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Server port |
| `FRONTEND_URL` | `http://localhost:3000` | CORS allowed origin |
| `UPLOAD_DIR` | `./uploads` | Incoming video storage |
| `OUTPUT_DIR` | `./outputs` | Converted video storage |
| `MAX_FILE_SIZE_MB` | `100` | Upload size cap |
| `FILE_MAX_AGE_HOURS` | `2` | Auto-cleanup age |

### Frontend (.env.local)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | Backend base URL |
