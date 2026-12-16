import { useEffect, useState } from 'react';
import { Banknote, Check, Copy, CreditCard, HelpCircle, Printer, QrCode, Smartphone, X } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from './StatusBadge';

export default function InvoiceModal({ invoiceId, onClose, onPaid, allowPay = true }) {
  const [invoice, setInvoice] = useState(null);
  const [paySettings, setPaySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_SERVICE');
  const [upiSubOption, setUpiSubOption] = useState('QR');
  const [payerUpiId, setPayerUpiId] = useState('');
  const [txRef, setTxRef] = useState('');
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!invoiceId) return;
    setLoading(true);
    Promise.all([api.get(`/invoices/${invoiceId}`), api.get('/payments/settings')])
      .then(([invRes, setRes]) => {
        setInvoice(invRes.data.data);
        setPaySettings(setRes.data.data);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [invoiceId, showToast]);

  const handleCopyUpi = () => {
    if (!paySettings?.upi_id) return;
    navigator.clipboard.writeText(paySettings.upi_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      const { data } = await api.post('/payments', {
        invoice_id: invoice.id,
        payment_method: paymentMethod,
        ...(paymentMethod === 'UPI' ? { payer_upi_id: payerUpiId, transaction_ref: txRef || undefined } : {})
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

  const hasPendingCash = invoice?.payments?.some(
    (p) => p.payment_method === 'CASH_ON_SERVICE' && p.status === 'PENDING'
  );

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

            {/* Payment Options Section */}
            {allowPay && invoice.payment_status !== 'PAID' && (
              <div
                className="no-print"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  padding: 18,
                  borderRadius: 14,
                  background: 'rgba(183, 255, 53, 0.05)',
                  border: '1px solid rgba(183, 255, 53, 0.25)'
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 600 }}>Choose Payment Method</div>

                {/* Method Selector Cards */}
                <div className="grid-2" style={{ gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH_ON_SERVICE')}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 10,
                      border: paymentMethod === 'CASH_ON_SERVICE' ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                      background: paymentMethod === 'CASH_ON_SERVICE' ? 'rgba(183, 255, 53, 0.1)' : '#111512',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10
                    }}
                  >
                    <Banknote size={18} color="#B7FF35" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>Cash on Service Center</div>
                      <div style={{ fontSize: 11.5, color: '#A0A69F' }}>Pay in person on your service day</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 10,
                      border: paymentMethod === 'UPI' ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                      background: paymentMethod === 'UPI' ? 'rgba(183, 255, 53, 0.1)' : '#111512',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10
                    }}
                  >
                    <Smartphone size={18} color="#B7FF35" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>UPI Payment</div>
                      <div style={{ fontSize: 11.5, color: '#A0A69F' }}>UPI QR Code Photo or UPI ID</div>
                    </div>
                  </button>
                </div>

                {/* Secondary Methods */}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { id: 'CARD', label: 'Card' },
                    { id: 'BANK_TRANSFER', label: 'Bank Transfer' }
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`btn btn-sm ${paymentMethod === m.id ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Cash on Service Center Help Box */}
                {paymentMethod === 'CASH_ON_SERVICE' && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: '#111512',
                      border: '1px solid #292F2A',
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start'
                    }}
                  >
                    <HelpCircle size={18} color="#E89548" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div style={{ fontSize: 13, color: '#A0A69F', lineHeight: 1.5 }}>
                      <strong style={{ color: '#fff' }}>Cash on Service Center (Pay on Service Day):</strong>{' '}
                      {paySettings?.cash_on_service_note ||
                        'Pay directly in cash at the service center on the day of your service.'}
                      {hasPendingCash && (
                        <div style={{ color: '#B7FF35', marginTop: 6, fontWeight: 600 }}>
                          Cash on Service Center is already requested and awaiting workshop confirmation.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* UPI Section with Two Options: UPI QR Code Photo & UPI ID Photo */}
                {paymentMethod === 'UPI' && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: '#111512',
                      border: '1px solid #292F2A',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${upiSubOption === 'QR' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setUpiSubOption('QR')}
                      >
                        <QrCode size={14} /> UPI QR Code Photo
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${upiSubOption === 'ID' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setUpiSubOption('ID')}
                      >
                        <Smartphone size={14} /> UPI ID &amp; Photo
                      </button>
                    </div>

                    {upiSubOption === 'QR' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 10 }}>
                        {paySettings?.upi_qr_image ? (
                          <img
                            src={paySettings.upi_qr_image}
                            alt="Receiver UPI QR Code"
                            style={{ maxWidth: 220, maxHeight: 220, borderRadius: 12, border: '1px solid #292F2A', background: '#fff', padding: 6 }}
                          />
                        ) : (
                          <div style={{ fontSize: 13, color: '#A0A69F', textAlign: 'center', padding: 16 }}>
                            UPI QR Code photo has not been uploaded by the service center yet.
                          </div>
                        )}
                        {paySettings?.upi_id && (
                          <div className="font-mono" style={{ fontSize: 12.5, color: '#B7FF35' }}>
                            UPI ID: {paySettings.upi_id}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: 10, borderRadius: 8, background: '#171C18', border: '1px solid #292F2A' }}>
                          <div>
                            <div style={{ fontSize: 11, color: '#A0A69F' }}>Receiver UPI ID</div>
                            <div className="font-mono" style={{ fontSize: 14, color: '#B7FF35', fontWeight: 600 }}>
                              {paySettings?.upi_id || 'Not configured yet'}
                            </div>
                          </div>
                          {paySettings?.upi_id && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyUpi}>
                              {copied ? <Check size={14} color="#B7FF35" /> : <Copy size={14} />}
                              {copied ? 'Copied' : 'Copy UPI ID'}
                            </button>
                          )}
                        </div>

                        {paySettings?.upi_id_image && (
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: 11.5, color: '#A0A69F', marginBottom: 6 }}>Receiver UPI ID Photo</div>
                            <img
                              src={paySettings.upi_id_image}
                              alt="Receiver UPI ID"
                              style={{ maxWidth: 260, maxHeight: 190, borderRadius: 10, border: '1px solid #292F2A' }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="form-group">
                        <label className="form-label">Your UPI ID (Optional)</label>
                        <input
                          className="form-control"
                          placeholder="yourname@okaxis"
                          value={payerUpiId}
                          onChange={(e) => setPayerUpiId(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">UPI Transaction / UTR Ref (Optional)</label>
                        <input
                          className="form-control"
                          placeholder="e.g. 435112987654"
                          value={txRef}
                          onChange={(e) => setTxRef(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-primary"
                    onClick={handlePay}
                    disabled={paying || (paymentMethod === 'CASH_ON_SERVICE' && hasPendingCash)}
                  >
                    <CreditCard size={16} />
                    {paying
                      ? 'Processing...'
                      : paymentMethod === 'CASH_ON_SERVICE'
                        ? `Confirm Cash on Service Center (₹${Number(invoice.total_amount).toFixed(2)})`
                        : `Pay ₹${Number(invoice.total_amount).toFixed(2)}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
