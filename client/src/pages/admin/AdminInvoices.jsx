import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit2, FileText, Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import { Modal } from '../../components/Modal';

export default function AdminInvoices() {
  const { globalSearch } = useOutletContext() || { globalSearch: '' };
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewInvoiceId, setViewInvoiceId] = useState(null);
  const [editInvoice, setEditInvoice] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [createForm, setCreateForm] = useState({ booking_id: '', additional_charges: 0, discount_amount: 0, tax_rate: 8.5, notes: '' });
  const [editForm, setEditForm] = useState({ service_charges: 0, labour_charges: 0, parts_charges: 0, additional_charges: 0, discount_amount: 0, tax_rate: 8.5 });

  const { showToast } = useToast();

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/invoices?search=${encodeURIComponent(globalSearch || '')}`),
      api.get('/payments'),
      api.get('/bookings')
    ])
      .then(([invRes, payRes, bkRes]) => {
        setInvoices(invRes.data.data || []);
        setPayments(payRes.data.data || []);
        setBookings((bkRes.data.data || []).filter((b) => !b.invoice_id && b.status !== 'Cancelled'));
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [globalSearch, showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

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
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>Generate automated invoices, adjust taxes/discounts, and record payments.</p>
        </div>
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
                    Svc ${Number(inv.service_charges).toFixed(0)} + Lab ${Number(inv.labour_charges).toFixed(0)} + Parts ${Number(inv.parts_charges).toFixed(0)}
                  </td>
                  <td className="font-mono" style={{ fontWeight: 700 }}>${Number(inv.total_amount).toFixed(2)}</td>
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
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono" style={{ fontSize: 12 }}>{p.transaction_ref}</td>
                    <td className="font-mono">{p.invoice_number}</td>
                    <td>{p.customer_name}</td>
                    <td>{p.payment_method}</td>
                    <td className="font-mono" style={{ color: '#B7FF35' }}>${Number(p.amount).toFixed(2)}</td>
                    <td style={{ color: '#A0A69F' }}>{String(p.paid_at).slice(0, 10)}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
              <label className="form-label">Additional ($)</label>
              <input type="number" step="0.01" className="form-control" value={createForm.additional_charges} onChange={(e) => setCreateForm({ ...createForm, additional_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Discount ($)</label>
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
              <label className="form-label">Service ($)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.service_charges} onChange={(e) => setEditForm({ ...editForm, service_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Labour ($)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.labour_charges} onChange={(e) => setEditForm({ ...editForm, labour_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Parts ($)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.parts_charges} onChange={(e) => setEditForm({ ...editForm, parts_charges: e.target.value })} />
            </div>
          </div>
          <div className="grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Additional ($)</label>
              <input type="number" step="0.01" className="form-control" value={editForm.additional_charges} onChange={(e) => setEditForm({ ...editForm, additional_charges: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Discount ($)</label>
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
