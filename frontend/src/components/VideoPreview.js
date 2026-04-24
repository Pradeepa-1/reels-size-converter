'use client';

export default function VideoPreview({ downloadUrl, outputFilename, onReset }) {
  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Success badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
        <div style={{
          width: '28px', height: '28px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <polyline points="2,6.5 5,9.5 11,3.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '1.1rem', letterSpacing: '0.06em', color: '#d4d4f0' }}>
          Reel Ready!
        </span>
      </div>

      {/* 9:16 Video Preview */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="preview-9-16" style={{
          width: '100%', maxWidth: '180px',
          borderRadius: '18px',
          overflow: 'hidden',
          border: '1px solid rgba(255,63,108,0.2)',
          background: '#000',
          boxShadow: '0 0 40px rgba(255,63,108,0.1), 0 20px 60px rgba(0,0,0,0.6)',
        }}>
          <video src={downloadUrl} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }} />
        </div>
      </div>

      {/* Download button */}
      <a
        href={downloadUrl}
        download={outputFilename || 'reel.mp4'}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          width: '100%', padding: '14px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)',
          color: 'white', fontWeight: 600, fontSize: '0.95rem',
          textDecoration: 'none',
          transition: 'opacity 0.2s ease',
        }}
        onMouseOver={e => e.currentTarget.style.opacity = '0.9'}
        onMouseOut={e => e.currentTarget.style.opacity = '1'}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Download Reel
      </a>

      <button
        onClick={onReset}
        style={{
          width: '100%', padding: '12px',
          borderRadius: '14px',
          border: '1px solid #252535',
          background: 'transparent',
          color: '#5a5a75', fontSize: '0.85rem',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
        }}
        onMouseOver={e => { e.currentTarget.style.borderColor = '#7c3aed'; e.currentTarget.style.color = '#d4d4f0'; }}
        onMouseOut={e => { e.currentTarget.style.borderColor = '#252535'; e.currentTarget.style.color = '#5a5a75'; }}
      >
        Convert another video
      </button>
    </div>
  );
}
