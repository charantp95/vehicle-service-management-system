export default function HeroCarVisual() {
  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 22,
        background: 'radial-gradient(circle at 55% 42%, rgba(183,255,53,0.12), #111512 65%, #090B0A 100%)',
        border: '1px solid #292F2A',
        padding: '28px 24px 22px',
        overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0,0,0,0.65), 0 0 40px rgba(183,255,53,0.08)'
      }}
    >
      {/* Subtle HUD Grid */}
      <svg
        viewBox="0 0 760 400"
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Luxury sports sedan telemetry silhouette"
      >
        <defs>
          <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2A312B" />
            <stop offset="45%" stopColor="#171C18" />
            <stop offset="100%" stopColor="#0C0F0D" />
          </linearGradient>
          <linearGradient id="neonRim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(183,255,53,0.1)" />
            <stop offset="50%" stopColor="#B7FF35" />
            <stop offset="100%" stopColor="rgba(133,214,41,0.15)" />
          </linearGradient>
          <radialGradient id="floorGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(183,255,53,0.34)" />
            <stop offset="65%" stopColor="rgba(183,255,53,0.06)" />
            <stop offset="100%" stopColor="rgba(9,11,10,0)" />
          </radialGradient>
        </defs>

        {/* Grid lines */}
        <g stroke="rgba(41,47,42,0.5)" strokeWidth="1">
          <line x1="0" y1="320" x2="760" y2="320" />
          <line x1="40" y1="60" x2="720" y2="60" strokeDasharray="4 6" />
          <line x1="120" y1="20" x2="120" y2="360" strokeDasharray="3 8" />
          <line x1="640" y1="20" x2="640" y2="360" strokeDasharray="3 8" />
        </g>

        {/* Ground Glow */}
        <ellipse cx="380" cy="316" rx="295" ry="30" fill="url(#floorGlow)" />

        {/* Car Silhouette */}
        <path
          d="M 88 262
             C 86 234, 108 214, 155 204
             L 230 190
             C 278 142, 338 118, 428 118
             C 510 118, 566 142, 610 184
             L 668 194
             C 694 202, 704 220, 700 250
             L 688 272
             L 622 276
             C 618 232, 540 232, 536 276
             L 258 276
             C 254 232, 174 232, 170 276
             L 104 272 Z"
          fill="url(#bodyGrad)"
          stroke="#39423A"
          strokeWidth="2"
        />

        {/* Neon Rim Highlight along Roof & Shoulder */}
        <path
          d="M 160 203 L 232 190 C 280 143, 340 119, 428 119 C 508 119, 563 143, 608 184 L 664 194"
          fill="none"
          stroke="url(#neonRim)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Side Window Glass */}
        <path
          d="M 254 186 C 296 148, 348 130, 424 130 C 488 130, 538 146, 576 178 L 444 184 L 254 186 Z"
          fill="#0D120F"
          stroke="#2E3730"
          strokeWidth="1.5"
        />
        <line x1="418" y1="131" x2="426" y2="184" stroke="#292F2A" strokeWidth="3" />

        {/* Headlight & Taillight Accents */}
        <path d="M 650 212 L 692 216 L 682 228 L 642 222 Z" fill="#B7FF35" opacity="0.95" />
        <path d="M 96 220 L 132 214 L 128 224 L 94 226 Z" fill="#E89548" opacity="0.95" />

        {/* Telemetry Scan Line */}
        <line x1="214" y1="196" x2="214" y2="95" stroke="#B7FF35" strokeDasharray="3 4" opacity="0.55" />
        <circle cx="214" cy="95" r="4" fill="#B7FF35" />
        <line x1="578" y1="184" x2="578" y2="85" stroke="#E89548" strokeDasharray="3 4" opacity="0.55" />
        <circle cx="578" cy="85" r="4" fill="#E89548" />

        {/* Front & Rear Wheels */}
        {[214, 579].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="276" r="44" fill="#0A0C0B" stroke="#252B26" strokeWidth="4" />
            <circle cx={cx} cy="276" r="30" fill="#131814" stroke="#444E46" strokeWidth="2" />
            <circle cx={cx} cy="276" r="10" fill="#B7FF35" opacity="0.85" />
            <path
              d={`M ${cx - 22} ${276} L ${cx + 22} ${276} M ${cx} ${254} L ${cx} ${298} M ${cx - 16} ${260} L ${cx + 16} ${292} M ${cx + 16} ${260} L ${cx - 16} ${292}`}
              stroke="#58635A"
              strokeWidth="2"
            />
          </g>
        ))}

        {/* Telemetry Callout Labels */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="11">
          <rect x="130" y="64" width="170" height="30" rx="6" fill="#171C18" stroke="#292F2A" />
          <text x="142" y="83" fill="#B7FF35">BRAKE ROTOR: 98% NOMINAL</text>

          <rect x="492" y="54" width="175" height="30" rx="6" fill="#171C18" stroke="#292F2A" />
          <text x="504" y="73" fill="#E89548">ECU TELEMETRY: OPTIMAL</text>
        </g>
      </svg>

      {/* Bottom Live Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 12,
          paddingTop: 14,
          borderTop: '1px solid #292F2A'
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Diagnostic Latency
          </div>
          <div className="font-mono" style={{ fontSize: 15, fontWeight: 600, color: '#B7FF35' }}>
            12ms Live OBD-III
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Workshop Precision
          </div>
          <div className="font-mono" style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF' }}>
            60-Point Telemetry
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Turnaround SLA
          </div>
          <div className="font-mono" style={{ fontSize: 15, fontWeight: 600, color: '#E89548' }}>
            99.4% On-Time
          </div>
        </div>
      </div>
    </div>
  );
}
