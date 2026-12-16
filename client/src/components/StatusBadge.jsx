const STATUS_CLASS_MAP = {
  Pending: 'badge-orange',
  Confirmed: 'badge-blue',
  Inspection: 'badge-blue',
  'In Progress': 'badge-orange',
  'Quality Check': 'badge-green',
  Completed: 'badge-green',
  Cancelled: 'badge-red',
  PAID: 'badge-green',
  PARTIAL: 'badge-orange',
  UNPAID: 'badge-red',
  REFUNDED: 'badge-muted',
  AVAILABLE: 'badge-green',
  BUSY: 'badge-orange',
  OFF_DUTY: 'badge-muted',
  URGENT: 'badge-orange',
  STANDARD: 'badge-muted',
  SUCCESS: 'badge-green',
  PENDING: 'badge-orange',
  FAILED: 'badge-red'
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-muted';
  return (
    <span className={`badge ${cls}`}>
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: 'currentColor'
        }}
      />
      {status}
    </span>
  );
}
