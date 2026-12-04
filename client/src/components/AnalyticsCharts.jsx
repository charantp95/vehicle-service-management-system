export function RevenueBarChart({ data = [] }) {
  if (!data.length) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: '#A0A69F', fontSize: 13 }}>
        No paid invoice telemetry available yet.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Number(d.revenue) || 0), 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 16,
          height: 210,
          padding: '16px 12px 6px',
          borderBottom: '1px solid #292F2A'
        }}
      >
        {data.map((item) => {
          const val = Number(item.revenue) || 0;
          const pct = Math.max(8, Math.round((val / maxVal) * 100));
          return (
            <div
              key={item.month_key || item.month_label}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                height: '100%',
                justifyContent: 'flex-end'
              }}
            >
              <span className="font-mono" style={{ fontSize: 11.5, color: '#B7FF35' }}>
                ₹{val.toLocaleString('en-IN')}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 52,
                  height: `${pct}%`,
                  borderRadius: '10px 10px 4px 4px',
                  background: 'linear-gradient(180deg, #B7FF35 0%, rgba(133, 214, 41, 0.35) 100%)',
                  boxShadow: '0 0 18px rgba(183, 255, 53, 0.16)',
                  transition: 'height 0.5s cubic-bezier(0.22, 1, 0.36, 1)'
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, padding: '0 12px' }}>
        {data.map((item) => (
          <div
            key={item.month_key || item.month_label}
            style={{ flex: 1, textAlign: 'center', fontSize: 12, color: '#A0A69F' }}
          >
            {item.month_label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BreakdownBars({ items = [], labelKey = 'name', valueKey = 'count', suffix = '' }) {
  const maxVal = Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {items.map((item, idx) => {
        const val = Number(item[valueKey]) || 0;
        const pct = Math.round((val / maxVal) * 100);
        const barColor = idx % 3 === 1 ? '#E89548' : '#B7FF35';
        return (
          <div key={item[labelKey]} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#FFFFFF', fontWeight: 500 }}>{item[labelKey]}</span>
              <span className="font-mono" style={{ color: '#A0A69F' }}>
                {suffix === '$' || suffix === '₹' ? `₹${val.toLocaleString('en-IN')}` : `${val}${suffix}`}
              </span>
            </div>
            <div
              style={{
                height: 7,
                borderRadius: 99,
                background: '#111512',
                border: '1px solid #292F2A',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 99,
                  background: barColor,
                  transition: 'width 0.5s ease'
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
