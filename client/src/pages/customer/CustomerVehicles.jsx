import { useCallback, useEffect, useState } from 'react';
import { Car, Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import { Modal, ConfirmDialog } from '../../components/Modal';

const INITIAL_FORM = {
  make: '',
  model: '',
  year: new Date().getFullYear(),
  license_plate: '',
  vin: '',
  color: '',
  fuel_type: 'PETROL',
  transmission: 'AUTOMATIC',
  mileage: 0
};

export default function CustomerVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const fetchVehicles = useCallback(() => {
    setLoading(true);
    api
      .get('/vehicles')
      .then((res) => setVehicles(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({
      make: v.make,
      model: v.model,
      year: v.year,
      license_plate: v.license_plate,
      vin: v.vin || '',
      color: v.color || '',
      fuel_type: v.fuel_type,
      transmission: v.transmission,
      mileage: v.mileage
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/vehicles/${editingId}`, form);
        showToast('Vehicle updated.');
      } else {
        await api.post('/vehicles', form);
        showToast('Vehicle added to your garage.');
      }
      setModalOpen(false);
      fetchVehicles();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/vehicles/${deleteTarget.id}`);
      showToast('Vehicle removed.');
      setDeleteTarget(null);
      fetchVehicles();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>My Vehicles</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
            Add and maintain multiple vehicles for instant service booking.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="Your garage is empty"
          description="Register your car or EV to track mileage, inspection history, and book appointments."
          action={<button className="btn btn-primary" onClick={openCreate}>Add Your First Vehicle</button>}
        />
      ) : (
        <div className="grid-3">
          {vehicles.map((v) => (
            <div key={v.id} className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>{v.year} {v.make} {v.model}</div>
                  <div className="font-mono" style={{ fontSize: 12.5, color: '#B7FF35', marginTop: 3 }}>
                    {v.license_plate}
                  </div>
                </div>
                <span className="badge badge-muted">{v.fuel_type}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12.5, color: '#A0A69F' }}>
                <div>Transmission: <strong style={{ color: '#fff' }}>{v.transmission}</strong></div>
                <div>Mileage: <strong style={{ color: '#fff' }}>{Number(v.mileage).toLocaleString()} mi</strong></div>
                <div>Color: <strong style={{ color: '#fff' }}>{v.color || '—'}</strong></div>
                <div>Services: <strong style={{ color: '#fff' }}>{v.total_services || 0}</strong></div>
              </div>

              {v.vin && (
                <div className="font-mono" style={{ fontSize: 11.5, color: '#A0A69F', padding: '6px 10px', borderRadius: 8, background: '#111512' }}>
                  VIN: {v.vin}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 10, borderTop: '1px solid #292F2A' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(v)}>
                  <Edit2 size={14} /> Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(v)}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Vehicle' : 'Register New Vehicle'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Make *</label>
              <input className="form-control" required placeholder="Porsche" value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Model *</label>
              <input className="form-control" required placeholder="911 Carrera" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </div>
          </div>

          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Year *</label>
              <input type="number" min="1980" max="2030" className="form-control" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">License Plate *</label>
              <input className="form-control" required placeholder="APX-911S" value={form.license_plate} onChange={(e) => setForm({ ...form, license_plate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Mileage</label>
              <input type="number" min="0" className="form-control" value={form.mileage} onChange={(e) => setForm({ ...form, mileage: e.target.value })} />
            </div>
          </div>

          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Fuel Type</label>
              <select className="form-control" value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}>
                <option value="PETROL">PETROL</option>
                <option value="DIESEL">DIESEL</option>
                <option value="ELECTRIC">ELECTRIC</option>
                <option value="HYBRID">HYBRID</option>
                <option value="CNG">CNG</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Transmission</label>
              <select className="form-control" value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })}>
                <option value="AUTOMATIC">AUTOMATIC</option>
                <option value="MANUAL">MANUAL</option>
                <option value="DCT">DCT</option>
                <option value="CVT">CVT</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <input className="form-control" placeholder="Obsidian Black" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">VIN (Optional)</label>
            <input className="form-control" placeholder="WP0AB2A99PS220145" value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Vehicle' : 'Save Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Vehicle"
        message={`Are you sure you want to remove ${deleteTarget?.year} ${deleteTarget?.make} ${deleteTarget?.model} (${deleteTarget?.license_plate})?`}
        confirmLabel="Remove Vehicle"
      />
    </div>
  );
}
