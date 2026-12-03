import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Calendar, Eye, Star, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import BookingTimeline from '../../components/BookingTimeline';
import { Modal, ConfirmDialog } from '../../components/Modal';

export default function CustomerBookings() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const { showToast } = useToast();

  const fetchBookings = useCallback(() => {
    setLoading(true);
    api
      .get(`/bookings?status=${statusFilter}&search=${encodeURIComponent(globalSearch || '')}`)
      .then((res) => setBookings(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [statusFilter, globalSearch, showToast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const openDetails = async (id) => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setDetail(data.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancel = async () => {
    try {
      await api.put(`/bookings/${cancelTarget.id}`, { status: 'Cancelled' });
      showToast('Booking cancelled.');
      setCancelTarget(null);
      fetchBookings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', { booking_id: reviewTarget.id, ...reviewForm });
      showToast('Review submitted. Thank you!');
      setReviewTarget(null);
      setReviewForm({ rating: 5, title: '', comment: '' });
      fetchBookings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Service Bookings &amp; Records</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
            Monitor live progress, inspect mechanic notes, and review completed visits.
          </p>
        </div>

        <select
          className="form-control"
          style={{ width: 190 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Inspection">Inspection</option>
          <option value="In Progress">In Progress</option>
          <option value="Quality Check">Quality Check</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings match this filter"
          description="Try clearing the status filter or schedule a new vehicle service."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {bookings.map((b) => (
            <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="font-mono" style={{ color: '#B7FF35', fontWeight: 700 }}>
                      {b.booking_ref}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 600, marginTop: 6 }}>
                    {b.year} {b.make} {b.model} ({b.license_plate}) — {b.service_name}
                  </h3>
                  <p style={{ fontSize: 13, color: '#A0A69F', marginTop: 3 }}>
                    {String(b.appointment_date).slice(0, 10)} at {b.time_slot} &bull; Mechanic:{' '}
                    {b.mechanic_name || 'Pending assignment'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openDetails(b.id)}>
                    <Eye size={14} /> Service Record
                  </button>
                  {b.status === 'Completed' && !b.review_id && (
                    <button className="btn btn-primary btn-sm" onClick={() => setReviewTarget(b)}>
                      <Star size={14} /> Rate Service
                    </button>
                  )}
                  {['Pending', 'Confirmed'].includes(b.status) && (
                    <button className="btn btn-danger btn-sm" onClick={() => setCancelTarget(b)}>
                      <XCircle size={14} /> Cancel
                    </button>
                  )}
                </div>
              </div>

              <BookingTimeline status={b.status} />
            </div>
          ))}
        </div>
      )}

      {/* Service Record Detail Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Service Record — ${detail.booking_ref}` : ''}
        subtitle={detail ? `${detail.year} ${detail.make} ${detail.model} (${detail.license_plate})` : ''}
        large
      >
        {detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <BookingTimeline status={detail.status} />
            <div className="grid-2" style={{ gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
                <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase' }}>Reported Problem</div>
                <p style={{ fontSize: 13.5, marginTop: 6 }}>{detail.problem_description}</p>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
                <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase' }}>Assigned Specialist</div>
                <p style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>{detail.mechanic_name || 'Not assigned yet'}</p>
                <p style={{ fontSize: 12.5, color: '#A0A69F' }}>{detail.mechanic_specialization}</p>
              </div>
            </div>

            {detail.service_record_id ? (
              <div style={{ padding: 16, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'grid', gap: 10 }}>
                <div>
                  <span style={{ fontSize: 12, color: '#B7FF35', fontWeight: 600 }}>Inspection Notes:</span>
                  <p style={{ fontSize: 13.5, color: '#ddd', marginTop: 2 }}>{detail.inspection_notes || '—'}</p>
                </div>
                <div>
                  <span style={{ fontSize: 12, color: '#B7FF35', fontWeight: 600 }}>Repair &amp; Calibration Details:</span>
                  <p style={{ fontSize: 13.5, color: '#ddd', marginTop: 2 }}>{detail.repair_details || '—'}</p>
                </div>
                {detail.parts_used?.length > 0 && (
                  <div>
                    <span style={{ fontSize: 12, color: '#B7FF35', fontWeight: 600 }}>OEM Spare Parts Installed:</span>
                    <ul style={{ marginTop: 6, paddingLeft: 18, fontSize: 13, color: '#A0A69F' }}>
                      {detail.parts_used.map((p) => (
                        <li key={p.id}>
                          {p.part_name} &times; {p.quantity} (${Number(p.line_total).toFixed(2)})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: '#A0A69F' }}>
                Technician inspection notes will appear here once workshop inspection begins.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Review Modal */}
      <Modal
        open={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        title="Rate Your Service Experience"
        subtitle={reviewTarget ? `${reviewTarget.service_name} (${reviewTarget.booking_ref})` : ''}
      >
        <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Star Rating</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                  className="btn btn-secondary btn-sm"
                  style={{ borderColor: reviewForm.rating >= n ? '#B7FF35' : '#292F2A' }}
                >
                  <Star size={16} fill={reviewForm.rating >= n ? '#B7FF35' : 'none'} color="#B7FF35" />
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Headline</label>
            <input
              className="form-control"
              placeholder="e.g. Immaculate calibration & fast turnaround"
              value={reviewForm.title}
              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Your Review *</label>
            <textarea
              rows={3}
              required
              className="form-control"
              placeholder="Share feedback on communication, repair quality, and accuracy..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Review</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Service Booking"
        message={`Cancel appointment ${cancelTarget?.booking_ref}? This releases your reserved bay slot.`}
        confirmLabel="Yes, Cancel Booking"
      />
    </div>
  );
}
