import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Calendar, Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';

const STATUSES = ['Pending', 'Confirmed', 'Inspection', 'In Progress', 'Quality Check', 'Completed', 'Cancelled'];

export default function AdminBookings() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [bookings, setBookings] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    customer_id: '',
    vehicle_id: '',
    service_category_id: '',
    mechanic_id: '',
    appointment_date: new Date().toISOString().slice(0, 10),
    time_slot: '10:30 AM',
    problem_description: '',
    priority: 'STANDARD'
  });

  const { showToast } = useToast();

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/bookings?status=${statusFilter}&search=${encodeURIComponent(globalSearch || '')}`),
      api.get('/mechanics'),
      api.get('/customers'),
      api.get('/vehicles'),
      api.get('/services')
    ])
      .then(([bRes, mRes, cRes, vRes, sRes]) => {
        setBookings(bRes.data.data || []);
        setMechanics(mRes.data.data || []);
        setCustomers(cRes.data.data || []);
        setVehicles(vRes.data.data || []);
        setServices(sRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [statusFilter, globalSearch, showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleAssignOrStatus = async (bookingId, patch) => {
    try {
      await api.put(`/bookings/${bookingId}`, patch);
      showToast('Booking updated.');
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/bookings', form);
      showToast('Appointment scheduled.');
      setCreateOpen(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const customerVehicles = form.customer_id
    ? vehicles.filter((v) => Number(v.customer_id) === Number(form.customer_id))
    : vehicles;

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Appointment &amp; Day Dispatch</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
            Assign master mechanics, update live status, and schedule walk-in appointments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-control" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> New Appointment
          </button>
        </div>
      </div>

      {bookings.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings found" description="Try adjusting the status filter or search query." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Customer &amp; Vehicle</th>
                <th>Service</th>
                <th>Schedule</th>
                <th>Assign Mechanic</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{b.booking_ref}</div>
                    <div style={{ fontSize: 11, color: '#A0A69F' }}>{b.priority}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                    <div style={{ fontSize: 12, color: '#A0A69F' }}>
                      {b.year} {b.make} {b.model} ({b.license_plate})
                    </div>
                  </td>
                  <td>
                    <div>{b.service_name}</div>
                    <div className="font-mono" style={{ fontSize: 12, color: '#85D629' }}>₹{Number(b.base_price).toFixed(2)}</div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    <div>{String(b.appointment_date).slice(0, 10)}</div>
                    <div style={{ color: '#A0A69F' }}>{b.time_slot}</div>
                  </td>
                  <td>
                    <select
                      className="form-control"
                      style={{ minWidth: 165, padding: '6px 10px', fontSize: 12.5 }}
                      value={b.mechanic_id || ''}
                      onChange={(e) => handleAssignOrStatus(b.id, { mechanic_id: e.target.value || null })}
                    >
                      <option value="">Unassigned</option>
                      {mechanics.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} ({m.availability_status})</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <StatusBadge status={b.status} />
                      <select
                        className="form-control"
                        style={{ minWidth: 145, padding: '5px 8px', fontSize: 12 }}
                        value={b.status}
                        onChange={(e) => handleAssignOrStatus(b.id, { status: e.target.value })}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Appointment">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Customer *</label>
            <select
              className="form-control"
              required
              value={form.customer_id}
              onChange={(e) => setForm({ ...form, customer_id: e.target.value, vehicle_id: '' })}
            >
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Vehicle *</label>
            <select className="form-control" required value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
              <option value="">Select vehicle...</option>
              {customerVehicles.map((v) => <option key={v.id} value={v.id}>{v.year} {v.make} {v.model} ({v.license_plate})</option>)}
            </select>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Service Category *</label>
              <select className="form-control" required value={form.service_category_id} onChange={(e) => setForm({ ...form, service_category_id: e.target.value })}>
                <option value="">Select service...</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name} (₹{s.base_price})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assign Mechanic</label>
              <select className="form-control" value={form.mechanic_id} onChange={(e) => setForm({ ...form, mechanic_id: e.target.value })}>
                <option value="">Assign later</option>
                {mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" className="form-control" required value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Time Slot *</label>
              <select className="form-control" value={form.time_slot} onChange={(e) => setForm({ ...form, time_slot: e.target.value })}>
                {['08:30 AM', '09:30 AM', '10:30 AM', '11:30 AM', '01:00 PM', '02:00 PM', '03:30 PM', '04:30 PM'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Problem Description *</label>
            <textarea rows={2} required className="form-control" value={form.problem_description} onChange={(e) => setForm({ ...form, problem_description: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Schedule Appointment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
