'use client';

export default function ProgressBar({ progress, status }) {
  const label = status === 'processing' ? `Converting your reel...` : status === 'done' ? 'Done!' : 'Starting...';
  return (
    <div className="animate-slide-up" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ fontSize: '0.82rem', color: '#5a5a75' }}>{label}</span>
        <span style={{
          fontSize: '0.82rem', fontWeight: 600,
          background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>{progress}%</span>
      </div>
      <div style={{ height: '6px', background: '#252535', borderRadius: '99px', overflow: 'hidden' }}>
        <div className="progress-fill" style={{ height: '100%', borderRadius: '99px', width: `${progress}%`, transition: 'width 0.5s ease' }} />
      </div>
      {/* Steps */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px' }}>
        {['Analyzing', 'Processing', 'Encoding', 'Finalizing'].map((step, i) => {
          const stepPct = (i + 1) * 25;
          const active = progress >= stepPct - 25;
          const done = progress >= stepPct;
          return (
            <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: done ? 'linear-gradient(135deg,#ff3f6c,#7c3aed)' : active ? 'rgba(255,63,108,0.4)' : '#252535',
                transition: 'all 0.4s ease',
              }} />
              <span style={{ fontSize: '0.65rem', color: done ? '#ff3f6c' : '#5a5a75', transition: 'color 0.4s' }}>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
