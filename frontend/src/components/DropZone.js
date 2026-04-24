'use client';
import { useRef, useState } from 'react';

const ACCEPT = 'video/mp4,video/quicktime,video/x-msvideo,video/webm,video/x-matroska,video/mpeg';

export default function DropZone({ onFile }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handle = (file) => {
    if (!file || !file.type.startsWith('video/')) return;
    onFile(file);
  };

  return (
    <div
      className={`drop-zone rounded-2xl p-10 text-center cursor-pointer select-none ${dragging ? 'active' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]); }}
    >
      <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => handle(e.target.files[0])} />

      {/* Animated icon */}
      <div className="animate-float mx-auto mb-6 w-20 h-20 rounded-2xl flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, rgba(255,63,108,0.15), rgba(124,58,237,0.15))', border: '1px solid rgba(255,63,108,0.2)' }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id="ig" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff3f6c" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="url(#ig)" strokeWidth="2" strokeLinecap="round" />
          <polyline points="17 8 12 3 7 8" stroke="url(#ig)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="3" x2="12" y2="15" stroke="url(#ig)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      <p style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: '1.8rem', letterSpacing: '0.05em', color: '#d4d4f0' }} className="mb-2">
        Drop your video here
      </p>
      <p style={{ color: '#5a5a75', fontSize: '0.85rem' }} className="mb-6">
        MP4 · MOV · AVI · WebM · up to 500MB
      </p>

      <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-white text-sm font-medium"
        style={{ background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        Browse Files
      </div>
    </div>
  );
}
