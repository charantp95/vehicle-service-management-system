import { useCallback, useEffect, useState } from 'react';
import { Edit2, Package, Plus, Trash2, Wrench } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';

export default function AdminServices() {
  const [tab, setTab] = useState('services');
  const [services, setServices] = useState([]);
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [svcModal, setSvcModal] = useState(false);
  const [editingSvc, setEditingSvc] = useState(null);
  const [svcForm, setSvcForm] = useState({ name: '', description: '', base_price: 199, estimated_duration_mins: 90, icon_name: 'Wrench', is_active: true });

  const [partModal, setPartModal] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [partForm, setPartForm] = useState({ part_number: '', name: '', category: 'General', unit_price: 50, stock_quantity: 10, reorder_level: 5, supplier: '' });

  const { showToast } = useToast();

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/services?all=true'), api.get('/parts')])
      .then(([sRes, pRes]) => {
        setServices(sRes.data.data || []);
        setParts(pRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const saveService = async (e) => {
    e.preventDefault();
    try {
      if (editingSvc) {
        await api.put(`/services/${editingSvc.id}`, svcForm);
        showToast('Service category updated.');
      } else {
        await api.post('/services', svcForm);
        showToast('Service category created.');
      }
      setSvcModal(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteService = async (id) => {
    try {
      const { data } = await api.delete(`/services/${id}`);
      showToast(data.message);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const savePart = async (e) => {
    e.preventDefault();
    try {
      if (editingPart) {
        await api.put(`/parts/${editingPart.id}`, partForm);
        showToast('Spare part updated.');
      } else {
        await api.post('/parts', partForm);
        showToast('Spare part added.');
      }
      setPartModal(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deletePart = async (id) => {
    try {
      await api.delete(`/parts/${id}`);
      showToast('Spare part deleted.');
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
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Services, Pricing &amp; Parts Catalog</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>Configure service packages, base pricing, and OEM spare parts stock.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className={`btn ${tab === 'services' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('services')}>
            <Wrench size={15} /> Service Categories ({services.length})
          </button>
          <button className={`btn ${tab === 'parts' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('parts')}>
            <Package size={15} /> Spare Parts ({parts.length})
          </button>
        </div>
      </div>

      {tab === 'services' ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingSvc(null);
                setSvcForm({ name: '', description: '', base_price: 199, estimated_duration_mins: 90, icon_name: 'Wrench', is_active: true });
                setSvcModal(true);
              }}
            >
              <Plus size={15} /> Add Service Category
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Service Package</th>
                  <th>Base Price</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: '#A0A69F', maxWidth: 460 }}>{s.description}</div>
                    </td>
                    <td className="font-mono" style={{ color: '#B7FF35', fontWeight: 700 }}>₹{Number(s.base_price).toFixed(2)}</td>
                    <td className="font-mono">{s.estimated_duration_mins} mins</td>
                    <td>
                      <span className={`badge ${s.is_active ? 'badge-green' : 'badge-muted'}`}>
                        {s.is_active ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingSvc(s);
                            setSvcForm({
                              name: s.name,
                              description: s.description,
                              base_price: s.base_price,
                              estimated_duration_mins: s.estimated_duration_mins,
                              icon_name: s.icon_name,
                              is_active: !!s.is_active
                            });
                            setSvcModal(true);
                          }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteService(s.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingPart(null);
                setPartForm({ part_number: '', name: '', category: 'General', unit_price: 50, stock_quantity: 10, reorder_level: 5, supplier: '' });
                setPartModal(true);
              }}
            >
              <Plus size={15} /> Add Spare Part
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part #</th>
                  <th>Part Name</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Stock</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono" style={{ color: '#B7FF35' }}>{p.part_number}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: '#A0A69F' }}>{p.supplier || 'OEM Direct'}</div>
                    </td>
                    <td><span className="badge badge-muted">{p.category}</span></td>
                    <td className="font-mono">₹{Number(p.unit_price).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${p.stock_quantity <= p.reorder_level ? 'badge-orange' : 'badge-green'}`}>
                        {p.stock_quantity} units
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingPart(p);
                            setPartForm({
                              part_number: p.part_number,
                              name: p.name,
                              category: p.category,
                              unit_price: p.unit_price,
                              stock_quantity: p.stock_quantity,
                              reorder_level: p.reorder_level,
                              supplier: p.supplier || ''
                            });
                            setPartModal(true);
                          }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deletePart(p.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Service Modal */}
      <Modal open={svcModal} onClose={() => setSvcModal(false)} title={editingSvc ? 'Edit Service Category' : 'New Service Category'}>
        <form onSubmit={saveService} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Service Name *</label>
            <input className="form-control" required value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea rows={3} className="form-control" required value={svcForm.description} onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })} />
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Base Price (₹)</label>
              <input type="number" step="0.01" className="form-control" required value={svcForm.base_price} onChange={(e) => setSvcForm({ ...svcForm, base_price: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (mins)</label>
              <input type="number" className="form-control" required value={svcForm.estimated_duration_mins} onChange={(e) => setSvcForm({ ...svcForm, estimated_duration_mins: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Icon</label>
              <select className="form-control" value={svcForm.icon_name} onChange={(e) => setSvcForm({ ...svcForm, icon_name: e.target.value })}>
                {['Wrench', 'Activity', 'Droplets', 'Disc', 'Zap', 'Compass', 'Gauge', 'Wind', 'ShieldCheck'].map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setSvcModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Service</button>
          </div>
        </form>
      </Modal>

      {/* Part Modal */}
      <Modal open={partModal} onClose={() => setPartModal(false)} title={editingPart ? 'Edit Spare Part' : 'Add Spare Part'}>
        <form onSubmit={savePart} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Part Number *</label>
              <input className="form-control" required value={partForm.part_number} onChange={(e) => setPartForm({ ...partForm, part_number: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input className="form-control" value={partForm.category} onChange={(e) => setPartForm({ ...partForm, category: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Part Name *</label>
            <input className="form-control" required value={partForm.name} onChange={(e) => setPartForm({ ...partForm, name: e.target.value })} />
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Unit Price (₹)</label>
              <input type="number" step="0.01" className="form-control" required value={partForm.unit_price} onChange={(e) => setPartForm({ ...partForm, unit_price: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Stock Qty</label>
              <input type="number" className="form-control" required value={partForm.stock_quantity} onChange={(e) => setPartForm({ ...partForm, stock_quantity: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Reorder Level</label>
              <input type="number" className="form-control" value={partForm.reorder_level} onChange={(e) => setPartForm({ ...partForm, reorder_level: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Supplier</label>
            <input className="form-control" value={partForm.supplier} onChange={(e) => setPartForm({ ...partForm, supplier: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setPartModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Part</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
