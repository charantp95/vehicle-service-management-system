import { X, AlertTriangle } from 'lucide-react';

export function Modal({ open, onClose, title, subtitle, children, large = false }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop no-print" onClick={onClose}>
      <div
        className={`modal-card ${large ? 'modal-card-lg' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 20,
            paddingBottom: 14,
            borderBottom: '1px solid #292F2A'
          }}
        >
          <div>
            <h3 style={{ fontSize: 19, fontWeight: 600 }}>{title}</h3>
            {subtitle && (
              <p style={{ fontSize: 13, color: '#A0A69F', marginTop: 3 }}>{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-sm"
            style={{ padding: 6 }}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', loading = false }) {
  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 22 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(232, 149, 72, 0.14)',
            border: '1px solid rgba(232, 149, 72, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <AlertTriangle size={20} color="#E89548" />
        </div>
        <p style={{ fontSize: 14, color: '#A0A69F', lineHeight: 1.6 }}>{message}</p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn btn-secondary" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
