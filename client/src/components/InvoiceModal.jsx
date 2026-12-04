import { useEffect, useState } from 'react';
import { Printer, CreditCard, X } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from './StatusBadge';

export default function InvoiceModal({ invoiceId, onClose, onPaid, allowPay = true }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const { showToast } = useToast();

  useEffect(() => {
    if (!invoiceId) return;
    setLoading(true);
    api
      .get(`/invoices/${invoiceId}`)
      .then((res) => setInvoice(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [invoiceId, showToast]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const { data } = await api.post('/payments', {
        invoice_id: invoice.id,
        payment_method: paymentMethod
      });
      showToast(data.message);
      const refreshed = await api.get(`/invoices/${invoice.id}`);
      setInvoice(refreshed.data.data);
      if (onPaid) onPaid();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  if (!invoiceId) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card-lg print-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
            paddingBottom: 14,
            borderBottom: '1px solid #292F2A'
          }}
        >
          <span style={{ fontSize: 13, color: '#A0A69F' }}>Automated Tax Invoice</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Print Invoice
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={17} />
            </button>
          </div>
        </div>

        {loading || !invoice ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#A0A69F' }}>
            Loading invoice details...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <div className="font-display" style={{ fontSize: 24, fontWeight: 700 }}>
                  APEX<span style={{ color: '#B7FF35' }}>DRIVE</span>
                </div>
                <p style={{ fontSize: 12.5, color: '#A0A69F' }}>
                  Precision Automotive Engineering &amp; Service Center
                </p>
                <p style={{ fontSize: 12.5, color: '#A0A69F' }}>
                  500 Telemetry Way, San Francisco, CA 94107
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#B7FF35' }}>
                  {invoice.invoice_number}
                </div>
                <div style={{ fontSize: 12.5, color: '#A0A69F', margin: '4px 0 8px' }}>
                  Ref: {invoice.booking_ref} &bull; Issued {String(invoice.issued_at).slice(0, 10)}
                </div>
                <StatusBadge status={invoice.payment_status} />
              </div>
            </div>

            {/* Customer & Vehicle Grid */}
            <div className="grid-2" style={{ gap: 14 }}>
              <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
                <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase', marginBottom: 6 }}>
                  Billed To
                </div>
                <div style={{ fontWeight: 600 }}>{invoice.customer_name}</div>
                <div style={{ fontSize: 13, color: '#A0A69F' }}>{invoice.customer_email}</div>
                {invoice.customer_phone && (
                  <div style={{ fontSize: 13, color: '#A0A69F' }}>{invoice.customer_phone}</div>
                )}
                {invoice.customer_address && (
                  <div style={{ fontSize: 12.5, color: '#A0A69F', marginTop: 4 }}>
                    {invoice.customer_address} {invoice.customer_city}
                  </div>
                )}
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
                <div style={{ fontSize: 11, color: '#A0A69F', textTransform: 'uppercase', marginBottom: 6 }}>
                  Vehicle &amp; Service
                </div>
                <div style={{ fontWeight: 600 }}>
                  {invoice.year} {invoice.make} {invoice.model}
                </div>
                <div className="font-mono" style={{ fontSize: 12.5, color: '#B7FF35' }}>
                  Plate: {invoice.license_plate}
                </div>
                <div style={{ fontSize: 13, color: '#A0A69F', marginTop: 4 }}>
                  {invoice.service_name}
                </div>
                {invoice.mechanic_name && (
                  <div style={{ fontSize: 12.5, color: '#A0A69F' }}>
                    Lead Tech: {invoice.mechanic_name}
                  </div>
                )}
              </div>
            </div>

            {/* Line Items Table */}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Qty / Hrs</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Base Service Package — {invoice.service_name}</td>
                    <td className="font-mono">1</td>
                    <td className="font-mono" style={{ textAlign: 'right' }}>
                      ₹{Number(invoice.service_charges).toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td>Technician Labour Charges</td>
                    <td className="font-mono">{invoice.labour_hours || 1} hrs</td>
                    <td className="font-mono" style={{ textAlign: 'right' }}>
                      ₹{Number(invoice.labour_charges).toFixed(2)}
                    </td>
                  </tr>
                  {invoice.parts_used?.map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.part_name}{' '}
                        <span className="font-mono" style={{ fontSize: 11, color: '#A0A69F' }}>
                          ({p.part_number})
                        </span>
                      </td>
                      <td className="font-mono">
                        {p.quantity} x ₹{Number(p.unit_price).toFixed(2)}
                      </td>
                      <td className="font-mono" style={{ textAlign: 'right' }}>
                        ₹{Number(p.line_total).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {Number(invoice.parts_charges) > 0 && (!invoice.parts_used || !invoice.parts_used.length) && (
                    <tr>
                      <td>OEM Spare Parts &amp; Consumables</td>
                      <td className="font-mono">—</td>
                      <td className="font-mono" style={{ textAlign: 'right' }}>
                        ₹{Number(invoice.parts_charges).toFixed(2)}
                      </td>
                    </tr>
                  )}
                  {Number(invoice.additional_charges) > 0 && (
                    <tr>
                      <td>Additional Diagnostic / Day Charges</td>
                      <td className="font-mono">1</td>
                      <td className="font-mono" style={{ textAlign: 'right' }}>
                        ₹{Number(invoice.additional_charges).toFixed(2)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div
                style={{
                  width: '100%',
                  maxWidth: 320,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 16,
                  borderRadius: 12,
                  background: '#111512',
                  border: '1px solid #292F2A'
                }}
              >
                {Number(invoice.discount_amount) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: '#A0A69F' }}>Discount</span>
                    <span className="font-mono" style={{ color: '#85D629' }}>
                      -₹{Number(invoice.discount_amount).toFixed(2)}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#A0A69F' }}>Tax ({invoice.tax_rate}%)</span>
                  <span className="font-mono">₹{Number(invoice.tax_amount).toFixed(2)}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid #292F2A',
                    fontSize: 17,
                    fontWeight: 700
                  }}
                >
                  <span>Total Amount</span>
                  <span className="font-mono" style={{ color: '#B7FF35' }}>
                    ₹{Number(invoice.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Action */}
            {allowPay && invoice.payment_status !== 'PAID' && (
              <div
                className="no-print"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 16,
                  borderRadius: 12,
                  background: 'rgba(183, 255, 53, 0.06)',
                  border: '1px solid rgba(183, 255, 53, 0.25)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Method:</span>
                  <select
                    className="form-control"
                    style={{ width: 165 }}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="CARD">Credit / Debit Card</option>
                    <option value="UPI">UPI Instant</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="WALLET">Digital Wallet</option>
                    <option value="CASH">Workshop Cash</option>
                  </select>
                </div>
                <button className="btn btn-primary" onClick={handlePay} disabled={paying}>
                  <CreditCard size={16} />
                  {paying ? 'Processing...' : `Pay ₹${Number(invoice.total_amount).toFixed(2)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
