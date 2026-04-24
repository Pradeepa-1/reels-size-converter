'use client';

const MODES = [
  {
    id: 'blur_background',
    label: 'Blur Background',
    desc: 'No content loss — blurred fill on sides',
    icon: (
      <svg width="44" height="78" viewBox="0 0 44 78" fill="none">
        <rect width="44" height="78" rx="6" fill="#1a1a28" />
        <rect width="44" height="22" rx="6" fill="#ff3f6c" opacity="0.15" />
        <rect y="56" width="44" height="22" rx="6" fill="#ff3f6c" opacity="0.15" />
        <rect x="2" y="21" width="40" height="36" rx="3" fill="#7c3aed" opacity="0.7" />
        <circle cx="22" cy="39" r="8" fill="rgba(255,255,255,0.1)" />
        <polygon points="19,35 29,39 19,43" fill="white" opacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'center_crop',
    label: 'Center Crop',
    desc: 'Full frame fill — crops edges',
    icon: (
      <svg width="44" height="78" viewBox="0 0 44 78" fill="none">
        <rect width="44" height="78" rx="6" fill="#7c3aed" opacity="0.6" />
        <rect width="44" height="78" rx="6" fill="url(#cg)" opacity="0.5" />
        <defs>
          <linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff3f6c" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <circle cx="22" cy="39" r="9" fill="rgba(255,255,255,0.1)" />
        <polygon points="19,35 29,39 19,43" fill="white" opacity="0.95" />
        <line x1="0" y1="0" x2="8" y2="0" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="44" y1="0" x2="36" y2="0" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="44" y1="0" x2="44" y2="8" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="0" y1="78" x2="8" y2="78" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="0" y1="78" x2="0" y2="70" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="44" y1="78" x2="36" y2="78" stroke="white" strokeWidth="2.5" opacity="0.6" />
        <line x1="44" y1="78" x2="44" y2="70" stroke="white" strokeWidth="2.5" opacity="0.6" />
      </svg>
    ),
  },
];

export default function ModeSelector({ value, onChange }) {
  return (
    <div>
      <p style={{ color: '#5a5a75', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '10px', fontWeight: 500 }}>
        Conversion Mode
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onChange(m.id)}
            style={{
              position: 'relative',
              borderRadius: '14px',
              padding: '16px 14px',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              border: value === m.id ? '1.5px solid rgba(255,63,108,0.5)' : '1px solid #252535',
              background: value === m.id
                ? 'linear-gradient(135deg, rgba(255,63,108,0.08), rgba(124,58,237,0.08))'
                : '#13131f',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>{m.icon}</div>
            <p style={{
              fontFamily: 'Bebas Neue, sans-serif',
              fontSize: '1rem',
              letterSpacing: '0.05em',
              color: value === m.id ? '#ff3f6c' : '#d4d4f0',
              marginBottom: '4px',
            }}>
              {m.label}
            </p>
            <p style={{ color: '#5a5a75', fontSize: '0.75rem', lineHeight: 1.4 }}>{m.desc}</p>
            {value === m.id && (
              <div style={{
                position: 'absolute', top: '10px', right: '10px',
                width: '18px', height: '18px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #ff3f6c, #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                  <polyline points="1.5,4.5 3.5,6.5 7.5,2.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
