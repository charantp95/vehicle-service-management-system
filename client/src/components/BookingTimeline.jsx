import { Check } from 'lucide-react';

const STAGES = ['Pending', 'Confirmed', 'Inspection', 'In Progress', 'Quality Check', 'Completed'];

export default function BookingTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: 'rgba(239, 83, 80, 0.1)',
          border: '1px solid rgba(239, 83, 80, 0.3)',
          color: '#ff807d',
          fontSize: 13,
          fontWeight: 500
        }}
      >
        This booking was cancelled.
      </div>
    );
  }

  const currentIdx = STAGES.indexOf(status);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STAGES.length}, minmax(0, 1fr))`, gap: 8 }}>
      {STAGES.map((stage, idx) => {
        const done = idx < currentIdx || status === 'Completed';
        const active = idx === currentIdx && status !== 'Completed';
        return (
          <div key={stage} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                  flexShrink: 0,
                  background: done
                    ? '#B7FF35'
                    : active
                      ? 'rgba(232, 149, 72, 0.2)'
                      : '#111512',
                  color: done ? '#090B0A' : active ? '#E89548' : '#A0A69F',
                  border: active
                    ? '1.5px solid #E89548'
                    : done
                      ? '1.5px solid #B7FF35'
                      : '1px solid #292F2A'
                }}
              >
                {done ? <Check size={12} strokeWidth={3} /> : idx + 1}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 2,
                  background: done ? '#B7FF35' : '#292F2A',
                  opacity: idx === STAGES.length - 1 ? 0 : 1
                }}
              />
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: active || done ? 600 : 400,
                color: done ? '#B7FF35' : active ? '#E89548' : '#A0A69F'
              }}
            >
              {stage}
            </span>
          </div>
        );
      })}
    </div>
  );
}
