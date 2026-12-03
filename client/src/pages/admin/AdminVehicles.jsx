import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Car, Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import { Modal, ConfirmDialog } from '../../components/Modal';

const EMPTY = {
  customer_id: '',
  make: '',
  model: '',
  year: 2024,
  license_plate: '',
  vin: '',
  color: '',
  fuel_type: 'PETROL',
  transmission: 'AUTOMATIC',
  mileage: 0
};

export default function AdminVehicles() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/vehicles?search=${encodeURIComponent(globalSearch || '')}`),
      api.get('/customers')
    ])
      .then(([vRes, cRes]) => {
        setVehicles(vRes.data.data || []);
        setCustomers(cRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [globalSearch, showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/vehicles/${editing.id}`, form);
        showToast('Vehicle updated.');
      } else {
        await api.post('/vehicles', form);
        showToast('Vehicle added.');
      }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/vehicles/${deleteTarget.id}`);
      showToast('Vehicle deleted.');
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Fleet &amp; Vehicle Registry</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>Manage all registered customer vehicles across the workshop.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setForm({ ...EMPTY, customer_id: customers[0]?.id || '' });
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> Register Vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState icon={Car} title="No vehicles registered" description="Add a vehicle to get started." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Plate</th>
                <th>Owner</th>
                <th>Powertrain</th>
                <th>Mileage</th>
                <th>Services</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{v.year} {v.make} {v.model}</div>
                    <div className="font-mono" style={{ fontSize: 11.5, color: '#A0A69F' }}>{v.vin || 'No VIN'}</div>
                  </td>
                  <td className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{v.license_plate}</td>
                  <td>
                    <div>{v.owner_name}</div>
                    <div style={{ fontSize: 12, color: '#A0A69F' }}>{v.owner_email}</div>
                  </td>
                  <td><span className="badge badge-muted">{v.fuel_type}</span></td>
                  <td className="font-mono">{Number(v.mileage).toLocaleString()} mi</td>
                  <td className="font-mono">{v.total_services || 0}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditing(v);
                          setForm({
                            customer_id: v.customer_id,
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
                        }}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(v)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Vehicle' : 'Register Vehicle'}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!editing && (
            <div className="form-group">
              <label className="form-label">Owner Customer *</label>
              <select className="form-control" required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
              </select>
            </div>
          )}
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Make *</label>
              <input className="form-control" required value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Model *</label>
              <input className="form-control" required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </div>
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Year *</label>
              <input type="number" className="form-control" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Plate *</label>
              <input className="form-control" required value={form.license_plate} onChange={(e) => setForm({ ...form, license_plate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Mileage</label>
              <input type="number" className="form-control" value={form.mileage} onChange={(e) => setForm({ ...form, mileage: e.target.value })} />
            </div>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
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
              <label className="form-label">VIN</label>
              <input className="form-control" value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editing ? 'Update Vehicle' : 'Register Vehicle'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Vehicle"
        message={`Remove ${deleteTarget?.year} ${deleteTarget?.make} ${deleteTarget?.model} (${deleteTarget?.license_plate})?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
