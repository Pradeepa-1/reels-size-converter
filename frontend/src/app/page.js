'use client';
import { useState, useCallback } from 'react';
import DropZone from '@/components/DropZone';
import ModeSelector from '@/components/ModeSelector';
import ProgressBar from '@/components/ProgressBar';
import VideoPreview from '@/components/VideoPreview';
import { uploadVideo, startConversion, subscribeToProgress, getDownloadUrl, cleanupJob } from '@/lib/api';

const STAGES = { IDLE: 'idle', UPLOADING: 'uploading', READY: 'ready', CONVERTING: 'converting', DONE: 'done', ERROR: 'error' };

export default function Home() {
  const [stage, setStage] = useState(STAGES.IDLE);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [convProgress, setConvProgress] = useState(0);
  const [mode, setMode] = useState('blur_background');
  const [isPaid, setIsPaid] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [result, setResult] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [error, setError] = useState('');

  const handleFile = useCallback(async (file) => {
    setStage(STAGES.UPLOADING); setUploadProgress(0); setError('');
    try {
      const data = await uploadVideo(file, setUploadProgress);
      setUploadedFile(data); setJobId(data.jobId); setStage(STAGES.READY);
    } catch (e) { setError(e.message); setStage(STAGES.ERROR); }
  }, []);

  const handleConvert = useCallback(async () => {
    if (!uploadedFile) return;
    setStage(STAGES.CONVERTING); setConvProgress(0); setError('');
    try {
      await startConversion({ filename: uploadedFile.filename, mode, isPaid });
      const unsub = subscribeToProgress(jobId, (job) => {
        if (job.progress != null) setConvProgress(job.progress);
        if (job.status === 'done') { setResult({ downloadUrl: getDownloadUrl(job.outputFilename), outputFilename: job.outputFilename }); setStage(STAGES.DONE); }
        if (job.status === 'error') { setError(job.error || 'Conversion failed'); setStage(STAGES.ERROR); }
      });
      return () => unsub();
    } catch (e) { setError(e.message); setStage(STAGES.ERROR); }
  }, [uploadedFile, mode, isPaid, jobId]);

  const reset = useCallback(async () => {
    if (jobId) await cleanupJob(jobId).catch(() => {});
    setStage(STAGES.IDLE); setUploadProgress(0); setConvProgress(0);
    setUploadedFile(null); setResult(null); setJobId(null); setError('');
  }, [jobId]);

  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 16px', position: 'relative', zIndex: 1 }}>

      {/* Header */}
      <header style={{ width: '100%', maxWidth: '480px', marginBottom: '36px', textAlign: 'center' }}>
        {/* Live badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px', padding: '5px 14px', borderRadius: '99px', border: '1px solid rgba(255,63,108,0.2)', background: 'rgba(255,63,108,0.06)', fontSize: '0.72rem', color: '#ff3f6c', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 500 }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ff3f6c', display: 'inline-block', animation: 'pulse 2s infinite' }} />
          Free & Pro tiers
        </div>

        {/* Logo */}
        <div style={{ marginBottom: '12px' }}>
          <h1 style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '5rem', lineHeight: 1, letterSpacing: '0.03em', color: '#d4d4f0' }}>
            REELS<span style={{ background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CVT</span>
          </h1>
        </div>

        <p style={{ color: '#5a5a75', fontSize: '0.875rem', lineHeight: 1.6, maxWidth: '300px', margin: '0 auto' }}>
          Convert 16:9 landscape video to vertical 9:16 reels — blur background or center crop
        </p>

        {/* Stats row */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '20px' }}>
          {[['9:16', 'Output'], ['720p', 'Free'], ['1080p', 'Pro']].map(([val, label]) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '1.3rem', letterSpacing: '0.05em', background: 'linear-gradient(135deg,#ff3f6c,#7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{val}</div>
              <div style={{ fontSize: '0.65rem', color: '#5a5a75', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</div>
            </div>
          ))}
        </div>
      </header>

      {/* Main Card */}
      <div style={{
        width: '100%', maxWidth: '480px',
        borderRadius: '24px',
        border: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(19,19,31,0.9)',
        backdropFilter: 'blur(20px)',
        padding: '28px',
        boxShadow: '0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03)',
      }}>

        {/* IDLE */}
        {stage === STAGES.IDLE && <DropZone onFile={handleFile} />}

        {/* UPLOADING */}
        {stage === STAGES.UPLOADING && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} className="animate-fade-in">
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '1.5rem', letterSpacing: '0.05em', color: '#d4d4f0', marginBottom: '6px' }}>Uploading Video</div>
              <p style={{ color: '#5a5a75', fontSize: '0.82rem' }}>Please wait while we upload your file...</p>
            </div>
            <ProgressBar progress={uploadProgress} status="processing" />
          </div>
        )}

        {/* READY */}
        {stage === STAGES.READY && uploadedFile && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} className="animate-slide-up">

            {/* File info card */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '14px', background: '#0f0f1a', border: '1px solid #252535' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg,rgba(255,63,108,0.15),rgba(124,58,237,0.15))', border: '1px solid rgba(255,63,108,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <polygon points="23 7 16 12 23 17 23 7" stroke="#ff3f6c" strokeWidth="2" strokeLinejoin="round" />
                  <rect x="1" y="5" width="15" height="14" rx="2" stroke="#ff3f6c" strokeWidth="2" />
                </svg>
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ color: '#d4d4f0', fontSize: '0.85rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{uploadedFile.originalName}</p>
                <p style={{ color: '#5a5a75', fontSize: '0.72rem', marginTop: '2px' }}>
                  {uploadedFile.width}×{uploadedFile.height} · {(uploadedFile.duration || 0).toFixed(1)}s
                </p>
              </div>
              <div style={{ padding: '3px 10px', borderRadius: '99px', background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)', fontSize: '0.68rem', color: '#a78bfa', fontWeight: 500 }}>
                Ready
              </div>
            </div>

            <ModeSelector value={mode} onChange={setMode} />

            {/* Pro tier toggle */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderRadius: '14px', background: '#0f0f1a', border: '1px solid #252535' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#d4d4f0' }}>Pro Mode</span>
                  <span style={{ padding: '1px 8px', borderRadius: '99px', background: 'linear-gradient(135deg,#ff3f6c,#7c3aed)', fontSize: '0.62rem', color: 'white', fontWeight: 600 }}>DEMO</span>
                </div>
                <p style={{ fontSize: '0.72rem', color: '#5a5a75' }}>1080p output · No watermark</p>
              </div>
              <button
                onClick={() => setIsPaid(p => !p)}
                style={{
                  width: '46px', height: '26px', borderRadius: '99px',
                  background: isPaid ? 'linear-gradient(135deg,#ff3f6c,#7c3aed)' : '#252535',
                  border: 'none', cursor: 'pointer', position: 'relative', transition: 'all 0.25s ease',
                }}
              >
                <span style={{
                  position: 'absolute', top: '3px', width: '20px', height: '20px', borderRadius: '50%', background: 'white',
                  transition: 'left 0.25s ease', left: isPaid ? '23px' : '3px',
                }} />
              </button>
            </div>

            {/* Convert button */}
            <button
              onClick={handleConvert}
              style={{
                width: '100%', padding: '16px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)',
                border: 'none', color: 'white',
                fontFamily: 'Bebas Neue, sans-serif',
                fontSize: '1.3rem', letterSpacing: '0.1em',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 8px 24px rgba(255,63,108,0.25)',
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
            >
              Convert to Reel ↗
            </button>

            <button onClick={reset} style={{ background: 'none', border: 'none', color: '#5a5a75', fontSize: '0.8rem', cursor: 'pointer', padding: '4px', transition: 'color 0.2s' }}
              onMouseOver={e => e.currentTarget.style.color = '#d4d4f0'}
              onMouseOut={e => e.currentTarget.style.color = '#5a5a75'}
            >
              Choose different video
            </button>
          </div>
        )}

        {/* CONVERTING */}
        {stage === STAGES.CONVERTING && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '10px 0' }} className="animate-fade-in">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '1.6rem', letterSpacing: '0.05em', color: '#d4d4f0', marginBottom: '6px' }}>
                Processing Reel
              </div>
              <p style={{ color: '#5a5a75', fontSize: '0.82rem' }}>FFmpeg is working its magic ✨</p>
            </div>
            <ProgressBar progress={convProgress} status="processing" />
          </div>
        )}

        {/* DONE */}
        {stage === STAGES.DONE && result && (
          <VideoPreview downloadUrl={result.downloadUrl} outputFilename={result.outputFilename} onReset={reset} />
        )}

        {/* ERROR */}
        {stage === STAGES.ERROR && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-slide-up">
            <div style={{ padding: '16px', borderRadius: '14px', background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)' }}>
              <p style={{ color: '#f87171', fontWeight: 500, fontSize: '0.85rem', marginBottom: '4px' }}>Something went wrong</p>
              <p style={{ color: '#ef4444', fontSize: '0.78rem', opacity: 0.8 }}>{error}</p>
            </div>
            <button onClick={reset} style={{ width: '100%', padding: '12px', borderRadius: '14px', border: '1px solid #252535', background: 'transparent', color: '#5a5a75', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}>
              Try again
            </button>
          </div>
        )}
      </div>

      {/* Footer tier badges */}
      <div style={{ display: 'flex', gap: '20px', marginTop: '28px', fontSize: '0.75rem', color: '#5a5a75' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#252535', display: 'inline-block' }} />
          Free: 720p + watermark
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'linear-gradient(135deg,#ff3f6c,#7c3aed)', display: 'inline-block' }} />
          Pro: 1080p, no watermark
        </div>
      </div>
    </main>
  );
}
