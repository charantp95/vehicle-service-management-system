import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, Edit2, FileText, Plus, QrCode, Upload } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import { Modal } from '../../components/Modal';
import { DEFAULT_UPI_ID, DEFAULT_UPI_QR } from '../../utils/defaultPayment';

export default function AdminInvoices() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewInvoiceId, setViewInvoiceId] = useState(null);
  const [editInvoice, setEditInvoice] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [createForm, setCreateForm] = useState({ booking_id: '', additional_charges: 0, discount_amount: 0, tax_rate: 8.5, notes: '' });
  const [editForm, setEditForm] = useState({ service_charges: 0, labour_charges: 0, parts_charges: 0, additional_charges: 0, discount_amount: 0, tax_rate: 8.5 });
  const [paySettings, setPaySettings] = useState({
    upi_id: DEFAULT_UPI_ID,
    upi_qr_image: '',
    upi_id_image: '',
    cash_on_service_note: 'Pay directly at the service center on the day of your service.'
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const { showToast } = useToast();

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/invoices?search=${encodeURIComponent(globalSearch || '')}`),
      api.get('/payments'),
      api.get('/bookings'),
      api.get('/payments/settings')
    ])
      .then(([invRes, payRes, bkRes, setRes]) => {
        setInvoices(invRes.data.data || []);
        setPayments(payRes.data.data || []);
        setBookings((bkRes.data.data || []).filter((b) => !b.invoice_id && b.status !== 'Cancelled'));
        if (setRes.data.data) setPaySettings(setRes.data.data);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [globalSearch, showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleImageUpload = (field, file) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      return showToast('Image must be under 3 MB.', 'error');
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPaySettings((prev) => ({ ...prev, [field]: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/payments/settings', paySettings);
      showToast('Receiver UPI & Cash on Service Center settings saved.');
      setSettingsOpen(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleConfirmCash = async (paymentId) => {
    try {
      const { data } = await api.patch(`/payments/${paymentId}/confirm`);
      showToast(data.message);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    try {
      await api.post('/invoices', createForm);
      showToast('Automated invoice generated.');
      setCreateOpen(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateInvoice = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/invoices/${editInvoice.id}`, editForm);
      showToast('Invoice recalculated and saved.');
      setEditInvoice(null);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Invoices &amp; Payment Ledger</h1>
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
            Generate invoices, upload receiver UPI QR/ID photos, and confirm Cash on Service Center payments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => setSettingsOpen(true)}>
            <QrCode size={16} /> UPI &amp; Cash Settings
          </button>
          <button
            className="btn btn-primary"
            disabled={bookings.length === 0}
            onClick={() => {
              setCreateForm({ booking_id: bookings[0]?.id || '', additional_charges: 0, discount_amount: 0, tax_rate: 8.5, notes: '' });
              setCreateOpen(true);
            }}
          >
            <Plus size={16} /> Generate Invoice
          </button>
        </div>
      </div>

      {invoices.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices found" description="Invoices appear here automatically when services finish." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Customer &amp; Vehicle</th>
                <th>Breakdown</th>
                <th>Total</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <div className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{inv.invoice_number}</div>
                    <div className="font-mono" style={{ fontSize: 11.5, color: '#A0A69F' }}>{inv.booking_ref}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{inv.customer_name}</div>
                    <div style={{ fontSize: 12, color: '#A0A69F' }}>{inv.year} {inv.make} {inv.model}</div>
                  </td>
                  <td style={{ fontSize: 12, color: '#A0A69F' }}>
                    Svc ₹{Number(inv.service_charges).toFixed(0)} + Lab ₹{Number(inv.labour_charges).toFixed(0)} + Parts ₹{Number(inv.parts_charges).toFixed(0)}
                  </td>
                  <td className="font-mono" style={{ fontWeight: 700 }}>₹{Number(inv.total_amount).toFixed(2)}</td>
                  <td><StatusBadge status={inv.payment_status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditInvoice(inv);
                          setEditForm({
                            service_charges: inv.service_charges,
                            labour_charges: inv.labour_charges,
                            parts_charges: inv.parts_charges,
                            additional_charges: inv.additional_charges,
                            discount_amount: inv.discount_amount,
                            tax_rate: inv.tax_rate
                          });
                        }}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => setViewInvoiceId(inv.id)}>
                        View / Print
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {payments.length > 0 && (
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>Recent Payment Transactions</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Transaction Ref</th>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono" style={{ fontSize: 12 }}>{p.transaction_ref}</td>
                    <td className="font-mono">{p.invoice_number}</td>
                    <td>{p.customer_name}</td>
                    <td>
                      <div>{p.payment_method === 'CASH_ON_SERVICE' ? 'Cash on Service Center' : p.payment_method}</div>
                      {p.payer_upi_id && (
                        <div className="font-mono" style={{ fontSize: 11, color: '#A0A69F' }}>UPI: {p.payer_upi_id}</div>
                      )}
                    </td>
                    <td className="font-mono" style={{ color: '#B7FF35' }}>₹{Number(p.amount).toFixed(2)}</td>
                    <td style={{ color: '#A0A69F' }}>{String(p.paid_at).slice(0, 10)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      {p.status === 'PENDING' ? (
                        <button className="btn btn-primary btn-sm" onClick={() => handleConfirmCash(p.id)}>
                          <CheckCircle2 size={13} /> Confirm Cash
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, color: '#A0A69F' }}>Settled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Receiver UPI & Cash on Service Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Receiver UPI & Cash on Service Center Settings"
        subtitle="Upload your UPI QR Code photo, UPI ID & photo, and Cash on Service Center note for customers."
        large
      >
        <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Receiver UPI ID</label>
            <input
              className="form-control"
              placeholder="e.g. charanchikku1095-1@okicici"
              value={paySettings.upi_id || DEFAULT_UPI_ID}
              onChange={(e) => setPaySettings({ ...paySettings, upi_id: e.target.value })}
            />
          </div>

          <div className="grid-2" style={{ gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Upload size={14} color="#B7FF35" /> UPI QR Code Photo
              </label>
              <input
                type="file"
                accept="image/*"
                className="form-control"
                onChange={(e) => handleImageUpload('upi_qr_image', e.target.files[0])}
              />
              <div style={{ textAlign: 'center' }}>
                <img
                  src={paySettings.upi_qr_image || DEFAULT_UPI_QR}
                  alt="UPI QR Preview"
                  style={{ maxWidth: 160, maxHeight: 160, borderRadius: 8, background: '#fff', padding: 4 }}
                />
                {paySettings.upi_qr_image && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: '#ff807d', marginTop: 4 }}
                      onClick={() => setPaySettings({ ...paySettings, upi_qr_image: '' })}
                    >
                      Revert to Default QR
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Upload size={14} color="#E89548" /> UPI ID Photo
              </label>
              <input
                type="file"
                accept="image/*"
                className="form-control"
                onChange={(e) => handleImageUpload('upi_id_image', e.target.files[0])}
              />
              {paySettings.upi_id_image && (
                <div style={{ textAlign: 'center' }}>
                  <img
                    src={paySettings.upi_id_image}
                    alt="UPI ID Preview"
                    style={{ maxWidth: 180, maxHeight: 160, borderRadius: 8 }}
                  />
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: '#ff807d', marginTop: 4 }}
                      onClick={() => setPaySettings({ ...paySettings, upi_id_image: '' })}
                    >
                      Remove UPI ID Photo
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Cash on Service Center Help Note</label>
            <input
              className="form-control"
              value={paySettings.cash_on_service_note || ''}
              onChange={(e) => setPaySettings({ ...paySettings, cash_on_service_note: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setSettingsOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={savingSettings}>
              {savingSettings ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Generate Invoice Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Generate Invoice from Booking">
        <form onSubmit={handleCreateInvoice} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Select Unbilled Booking *</label>
            <select className="form-control" required value={createForm.booking_id} onChange={(e) => setCreateForm({ ...createForm, booking_id: e.target.value })}>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.booking_ref} — {b.customer_name} ({b.make} {b.model})</option>
              ))}
            </select>
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Additional (₹)</label>
              <input type="number" step="0.01" className="form-control" value={createForm.additional_charges} onChange={(e) => setCreateForm({ ...createForm, additional_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Discount (₹)</label>
              <input type="number" step="0.01" className="form-control" value={createForm.discount_amount} onChange={(e) => setCreateForm({ ...createForm, discount_amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Tax (%)</label>
              <input type="number" step="0.1" className="form-control" value={createForm.tax_rate} onChange={(e) => setCreateForm({ ...createForm, tax_rate: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Generate Invoice</button>
          </div>
        </form>
      </Modal>

      {/* Edit Invoice Modal */}
      <Modal open={!!editInvoice} onClose={() => setEditInvoice(null)} title={`Edit ${editInvoice?.invoice_number}`}>
        <form onSubmit={handleUpdateInvoice} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Service (₹)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.service_charges} onChange={(e) => setEditForm({ ...editForm, service_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Labour (₹)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.labour_charges} onChange={(e) => setEditForm({ ...editForm, labour_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Parts (₹)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.parts_charges} onChange={(e) => setEditForm({ ...editForm, parts_charges: e.target.value })} />
            </div>
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Additional (₹)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.additional_charges} onChange={(e) => setEditForm({ ...editForm, additional_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Discount (₹)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.discount_amount} onChange={(e) => setEditForm({ ...editForm, discount_amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Tax (%)</label>
              <input type="number" step="0.1" className="form-control" value={editForm.tax_rate} onChange={(e) => setEditForm({ ...editForm, tax_rate: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditInvoice(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save &amp; Recalculate</button>
          </div>
        </form>
      </Modal>

      <InvoiceModal invoiceId={viewInvoiceId} onClose={() => setViewInvoiceId(null)} onPaid={fetchAll} />
    </div>
  );
}
