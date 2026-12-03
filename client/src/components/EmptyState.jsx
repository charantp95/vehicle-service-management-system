import { Inbox } from 'lucide-react';

export function LoadingState({ label = 'Loading live data...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '56px 20px',
        gap: 14,
        color: '#A0A69F'
      }}
    >
      <div className="spinner" />
      <span style={{ fontSize: 13.5 }}>{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div
      className="card"
      style={{
        textAlign: 'center',
        padding: '48px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 14,
          background: 'rgba(183, 255, 53, 0.08)',
          border: '1px solid #292F2A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Icon size={24} color="#B7FF35" />
      </div>
      <h4 style={{ fontSize: 17, fontWeight: 600 }}>{title}</h4>
      <p style={{ fontSize: 13.5, color: '#A0A69F', maxWidth: 400 }}>{description}</p>
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
