import { useState } from 'react';
import { Award, QrCode, Save, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { DEFAULT_UPI_ADDRESS, DEFAULT_UPI_ID, DEFAULT_UPI_QR } from '../../utils/defaultPayment';

export default function MechanicProfile() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    specialization: user?.specialization || '',
    availability_status: user?.availability_status || 'AVAILABLE',
    bio: user?.bio || '',
    upi_id: user?.upi_id || DEFAULT_UPI_ID,
    upi_address: user?.upi_address || DEFAULT_UPI_ADDRESS,
    upi_qr_image: user?.upi_qr_image || ''
  });
  const [saving, setSaving] = useState(false);

  const handleQrUpload = (file) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      return showToast('QR image must be under 3 MB.', 'error');
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, upi_qr_image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      await refreshUser();
      showToast('Technician profile & UPI details updated.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 820, display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Technician Profile</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
            Manage your workshop availability, UPI ID, UPI address, and UPI QR code.
          </p>
        </div>
        <div className="badge badge-green">
          <Award size={14} /> {user?.certification || 'ASE Certified Specialist'}
        </div>
      </div>

      <form className="card" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h3 style={{ fontSize: 17, fontWeight: 600 }}>Technician Details</h3>
        <div className="grid-2" style={{ gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Primary Specialization</label>
            <input className="form-control" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Daily Availability Status</label>
            <select
              className="form-control"
              value={form.availability_status}
              onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BUSY">BUSY</option>
              <option value="OFF_DUTY">OFF_DUTY</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Bio &amp; Technical Focus</label>
          <textarea
            rows={2}
            className="form-control"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div style={{ height: 1, background: '#292F2A', margin: '4px 0' }} />

        {/* Mechanic UPI Configuration */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <QrCode size={18} color="#B7FF35" />
          <h3 style={{ fontSize: 17, fontWeight: 600 }}>UPI Payment Details &amp; QR Code</h3>
        </div>
        <p style={{ fontSize: 13, color: '#A0A69F', marginTop: -8 }}>
          Upload your UPI ID, UPI address/payee name, and UPI QR code photo to display at customer checkout.
        </p>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="form-group">
            <label className="form-label">UPI ID</label>
            <input
              className="form-control"
              placeholder="e.g. marcus.apex@okicici"
              value={form.upi_id}
              onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">UPI Address / Payee Name</label>
            <input
              className="form-control"
              placeholder="e.g. Marcus Sterling • ApexDrive Bay"
              value={form.upi_address}
              onChange={(e) => setForm({ ...form, upi_address: e.target.value })}
            />
          </div>
        </div>

        <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Upload size={14} color="#B7FF35" /> Upload UPI QR Code Photo
          </label>
          <input
            type="file"
            accept="image/*"
            className="form-control"
            onChange={(e) => handleQrUpload(e.target.files[0])}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 6 }}>
            <img
              src={form.upi_qr_image || DEFAULT_UPI_QR}
              alt="Mechanic UPI QR"
              style={{ maxWidth: 150, maxHeight: 150, borderRadius: 10, background: '#fff', padding: 6 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12.5, color: '#B7FF35', fontWeight: 600 }}>
                {form.upi_qr_image ? 'Custom Mechanic QR Active' : 'Permanent Default QR Active (Charan TP)'}
              </span>
              {form.upi_qr_image && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setForm({ ...form, upi_qr_image: '' })}
                >
                  Revert to Default QR
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Profile & UPI'}
          </button>
        </div>
      </form>
    </div>
  );
}
