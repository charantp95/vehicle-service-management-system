import { useCallback, useEffect, useState } from 'react';
import { CreditCard, FileText } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';

export default function CustomerInvoices() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);
  const { showToast } = useToast();

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/invoices'), api.get('/payments')])
      .then(([invRes, payRes]) => {
        setInvoices(invRes.data.data || []);
        setPayments(payRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <LoadingState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Invoices &amp; Payments</h1>
        <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
          View itemized service invoices, print receipts, and settle balances online.
        </p>
      </div>

      {invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices generated yet"
          description="Invoices are automatically generated once a vehicle service reaches completion."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Booking Ref</th>
                <th>Vehicle</th>
                <th>Service</th>
                <th>Total</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{inv.invoice_number}</td>
                  <td className="font-mono">{inv.booking_ref}</td>
                  <td>{inv.year} {inv.make} {inv.model}</td>
                  <td>{inv.service_name}</td>
                  <td className="font-mono" style={{ fontWeight: 600 }}>₹{Number(inv.total_amount).toFixed(2)}</td>
                  <td><StatusBadge status={inv.payment_status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedInvoiceId(inv.id)}>
                      {inv.payment_status === 'PAID' ? 'View / Print' : 'View & Pay'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {payments.length > 0 && (
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={18} color="#B7FF35" /> Payment History
          </h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Transaction Ref</th>
                  <th>Invoice</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono" style={{ fontSize: 12.5 }}>{p.transaction_ref}</td>
                    <td className="font-mono">{p.invoice_number}</td>
                    <td>{p.payment_method}</td>
                    <td className="font-mono" style={{ color: '#B7FF35' }}>₹{Number(p.amount).toFixed(2)}</td>
                    <td style={{ color: '#A0A69F' }}>{String(p.paid_at).slice(0, 10)}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InvoiceModal
        invoiceId={selectedInvoiceId}
        onClose={() => setSelectedInvoiceId(null)}
        onPaid={fetchData}
      />
    </div>
  );
}
