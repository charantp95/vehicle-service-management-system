import { Shield } from 'lucide-react';

export default function BrandLogo({ size = 'md' }) {
  const iconSize = size === 'sm' ? 18 : 22;
  const fontSize = size === 'sm' ? 17 : 20;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: size === 'sm' ? 32 : 38,
          height: size === 'sm' ? 32 : 38,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #B7FF35 0%, #85D629 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 18px rgba(183, 255, 53, 0.25)'
        }}
      >
        <Shield size={iconSize} color="#090B0A" strokeWidth={2.4} />
      </div>
      <div>
        <div
          className="font-display"
          style={{ fontSize, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}
        >
          APEX<span style={{ color: '#B7FF35' }}>DRIVE</span>
        </div>
        <div style={{ fontSize: 10, color: '#A0A69F', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
          Auto Care OS
        </div>
      </div>
    </div>
  );
}
