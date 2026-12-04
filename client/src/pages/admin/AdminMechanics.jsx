import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit2, Plus, Star, Trash2, Wrench } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { Modal, ConfirmDialog } from '../../components/Modal';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  password: '',
  specialization: '',
  experience_years: 5,
  certification: '',
  hourly_rate: 90,
  availability_status: 'AVAILABLE',
  bio: ''
};

export default function AdminMechanics() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const fetchMechanics = useCallback(() => {
    setLoading(true);
    api
      .get(`/mechanics?search=${encodeURIComponent(globalSearch || '')}`)
      .then((res) => setMechanics(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [globalSearch, showToast]);

  useEffect(() => {
    fetchMechanics();
  }, [fetchMechanics]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/mechanics/${editing.id}`, form);
        showToast('Mechanic updated.');
      } else {
        await api.post('/mechanics', form);
        showToast('Mechanic added.');
      }
      setModalOpen(false);
      fetchMechanics();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/mechanics/${deleteTarget.id}`);
      showToast('Mechanic deleted.');
      setDeleteTarget(null);
      fetchMechanics();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Technician Roster</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>Manage certified specialists, hourly rates, and day availability.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setForm(EMPTY);
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> Add Mechanic
        </button>
      </div>

      {mechanics.length === 0 ? (
        <EmptyState icon={Wrench} title="No mechanics found" description="Onboard your first workshop specialist." />
      ) : (
        <div className="grid-3">
          {mechanics.map((m) => (
            <div key={m.id} className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 600 }}>{m.name}</h3>
                  <div style={{ fontSize: 12.5, color: '#B7FF35', marginTop: 2 }}>{m.specialization}</div>
                </div>
                <StatusBadge status={m.availability_status} />
              </div>

              <div style={{ fontSize: 12.5, color: '#A0A69F' }}>{m.certification || 'ASE Certified'} &bull; {m.experience_years} yrs exp</div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: 10, borderRadius: 10, background: '#111512', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, color: '#A0A69F' }}>Active</div>
                  <div className="font-mono" style={{ fontWeight: 700, color: '#E89548' }}>{m.active_jobs}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#A0A69F' }}>Completed</div>
                  <div className="font-mono" style={{ fontWeight: 700, color: '#B7FF35' }}>{m.completed_jobs}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#A0A69F' }}>Rate/hr</div>
                  <div className="font-mono" style={{ fontWeight: 700 }}>₹{Number(m.hourly_rate).toFixed(0)}</div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid #292F2A' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#B7FF35' }}>
                  <Star size={14} fill="#B7FF35" /> {m.avg_rating || '5.0'}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditing(m);
                      setForm({
                        name: m.name,
                        email: m.email,
                        phone: m.phone || '',
                        password: '',
                        specialization: m.specialization,
                        experience_years: m.experience_years,
                        certification: m.certification || '',
                        hourly_rate: m.hourly_rate,
                        availability_status: m.availability_status,
                        bio: m.bio || ''
                      });
                      setModalOpen(true);
                    }}
                  >
                    <Edit2 size={13} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(m)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Mechanic' : 'Add Mechanic'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input type="email" className="form-control" required disabled={!!editing} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            {!editing && (
              <div className="form-group">
                <label className="form-label">Initial Password</label>
                <input type="password" className="form-control" placeholder="Default: Password@123" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Specialization</label>
            <input className="form-control" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Exp (Years)</label>
              <input type="number" className="form-control" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Hourly Rate (₹)</label>
              <input type="number" className="form-control" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={form.availability_status} onChange={(e) => setForm({ ...form, availability_status: e.target.value })}>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BUSY">BUSY</option>
                <option value="OFF_DUTY">OFF_DUTY</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Certification</label>
            <input className="form-control" value={form.certification} onChange={(e) => setForm({ ...form, certification: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editing ? 'Update Mechanic' : 'Add Mechanic'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Mechanic"
        message={`Remove mechanic ${deleteTarget?.name}?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
