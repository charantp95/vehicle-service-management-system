import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  HelpCircle,
  QrCode,
  Smartphone,
  Wrench
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import { DEFAULT_UPI_ADDRESS, DEFAULT_UPI_ID, DEFAULT_UPI_QR } from '../../utils/defaultPayment';

export default function BookServicePage() {
  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [paySettings, setPaySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentDone, setPaymentDone] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_SERVICE');
  const [upiSubOption, setUpiSubOption] = useState('QR');
  const [payerUpiId, setPayerUpiId] = useState('');
  const [txRef, setTxRef] = useState('');
  const [copied, setCopied] = useState(false);
  const [paying, setPaying] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    vehicle_id: '',
    service_category_id: '',
    problem_description: '',
    appointment_date: todayStr,
    time_slot: '',
    priority: 'STANDARD'
  });

  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([api.get('/vehicles'), api.get('/services'), api.get('/payments/settings')])
      .then(([vRes, sRes, pRes]) => {
        const vList = vRes.data.data || [];
        const sList = sRes.data.data || [];
        setVehicles(vList);
        setServices(sList);
        setPaySettings(pRes.data.data || null);
        if (vList.length) setForm((f) => ({ ...f, vehicle_id: vList[0].id }));
        if (sList.length) setForm((f) => ({ ...f, service_category_id: sList[0].id }));
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    if (!form.appointment_date) return;
    setLoadingSlots(true);
    api
      .get(`/bookings/slots?date=${form.appointment_date}`)
      .then((res) => setSlots(res.data.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoadingSlots(false));
  }, [form.appointment_date, showToast]);

  const selectedVehicle = vehicles.find((v) => Number(v.id) === Number(form.vehicle_id));
  const selectedService = services.find((s) => Number(s.id) === Number(form.service_category_id));

  const handleConfirmAndProceedToPayment = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', form);
      setCreatedBooking(data.data);
      showToast('Booking assigned to mechanic! Complete your payment below.');
      setStep(5);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeUpiId = createdBooking?.mechanic_upi_id || paySettings?.upi_id || DEFAULT_UPI_ID;
  const activeUpiAddress = createdBooking?.mechanic_upi_address || DEFAULT_UPI_ADDRESS;
  const activeQrImage = createdBooking?.mechanic_upi_qr_image || paySettings?.upi_qr_image || DEFAULT_UPI_QR;
  const activeIdImage = paySettings?.upi_id_image || null;

  const handleCopyUpi = () => {
    if (!activeUpiId) return;
    navigator.clipboard.writeText(activeUpiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCompletePayment = async () => {
    if (!createdBooking?.invoice_id) return;
    setPaying(true);
    try {
      const { data } = await api.post('/payments', {
        invoice_id: createdBooking.invoice_id,
        payment_method: paymentMethod,
        ...(paymentMethod === 'UPI' ? { payer_upi_id: payerUpiId, transaction_ref: txRef || undefined } : {})
      });
      setPaymentDone(data.data);
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <LoadingState />;

  if (vehicles.length === 0) {
    return (
      <EmptyState
        icon={Wrench}
        title="Add a vehicle before booking"
        description="You need at least one vehicle registered in your garage to schedule a day appointment."
        action={<Link to="/customer/vehicles" className="btn btn-primary">Register Vehicle</Link>}
      />
    );
  }

  if (createdBooking && paymentDone) {
    return (
      <div className="card" style={{ maxWidth: 660, margin: '20px auto', textAlign: 'center', padding: 36 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'rgba(183, 255, 53, 0.14)',
            border: '1px solid #B7FF35',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px'
          }}
        >
          <CheckCircle2 size={32} color="#B7FF35" />
        </div>
        <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>Booking &amp; Payment Confirmed!</h2>
        <p style={{ color: '#A0A69F', marginBottom: 22 }}>
          Your booking has been sent to mechanic{' '}
          <strong style={{ color: '#fff' }}>{createdBooking.mechanic_name || 'Specialist'}</strong> and payment is logged with Admin.
        </p>
        <div
          className="font-mono"
          style={{
            display: 'inline-block',
            padding: '12px 24px',
            borderRadius: 12,
            background: '#111512',
            border: '1px solid #B7FF35',
            color: '#B7FF35',
            fontSize: 22,
            fontWeight: 700,
            marginBottom: 24
          }}
        >
          {createdBooking.booking_ref}
        </div>
        <div style={{ textAlign: 'left', padding: 16, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', marginBottom: 24, fontSize: 13.5, display: 'grid', gap: 8 }}>
          <div>Vehicle: <strong>{createdBooking.year} {createdBooking.make} {createdBooking.model} ({createdBooking.license_plate})</strong></div>
          <div>Service: <strong>{createdBooking.service_name}</strong></div>
          <div>Schedule: <strong>{String(createdBooking.appointment_date).slice(0, 10)} at {createdBooking.time_slot}</strong></div>
          <div>Assigned Mechanic: <strong>{createdBooking.mechanic_name || 'Assigned'}</strong></div>
          <div>Invoice #: <strong className="font-mono">{createdBooking.invoice_number}</strong></div>
          <div>
            Payment:{' '}
            <strong style={{ color: '#B7FF35' }}>
              {paymentDone.payment_method === 'CASH_ON_SERVICE' ? 'COD — Cash on Service Center (Pay on Service Day)' : `${paymentDone.payment_method} (${paymentDone.status})`}
            </strong>
          </div>
          <div>Amount: <strong className="font-mono" style={{ color: '#B7FF35' }}>₹{Number(paymentDone.amount).toFixed(2)}</strong></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <Link to="/customer/bookings" className="btn btn-primary">Track Service Progress</Link>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setCreatedBooking(null);
              setPaymentDone(null);
              setStep(1);
              setForm((f) => ({ ...f, problem_description: '', time_slot: '' }));
            }}
          >
            Book Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>Book Vehicle Service</h1>
        <p style={{ color: '#A0A69F', fontSize: 14 }}>
          Follow the guided workflow to reserve your service day, assign a mechanic, and complete payment.
        </p>
      </div>

      {/* 5-Step Stepper */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, padding: 14 }}>
        {[
          { num: 1, title: 'Vehicle & Service' },
          { num: 2, title: 'Problem Details' },
          { num: 3, title: 'Date & Time' },
          { num: 4, title: 'Review' },
          { num: 5, title: 'Payment' }
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div
              key={s.num}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 10,
                background: active ? 'rgba(183, 255, 53, 0.1)' : 'transparent',
                border: active ? '1px solid rgba(183, 255, 53, 0.35)' : '1px solid transparent'
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: done || active ? '#B7FF35' : '#111512',
                  color: done || active ? '#090B0A' : '#A0A69F',
                  border: '1px solid #292F2A',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11.5,
                  fontWeight: 700,
                  flexShrink: 0
                }}
              >
                {s.num}
              </div>
              <span style={{ fontSize: 12, fontWeight: active ? 600 : 400, color: active ? '#fff' : '#A0A69F' }}>
                {s.title}
              </span>
            </div>
          );
        })}
      </div>

      {/* Step Panels */}
      <div className="card">
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 12 }}>1. Select Your Vehicle</h3>
              <div className="grid-2" style={{ gap: 12 }}>
                {vehicles.map((v) => {
                  const selected = Number(form.vehicle_id) === Number(v.id);
                  return (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => setForm({ ...form, vehicle_id: v.id })}
                      style={{
                        textAlign: 'left',
                        padding: 14,
                        borderRadius: 12,
                        background: selected ? 'rgba(183, 255, 53, 0.08)' : '#111512',
                        border: selected ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                        color: '#fff',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{v.year} {v.make} {v.model}</div>
                      <div className="font-mono" style={{ fontSize: 12, color: '#B7FF35', marginTop: 3 }}>
                        {v.license_plate} &bull; {v.fuel_type}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 12 }}>2. Choose Service Category</h3>
              <div className="grid-2" style={{ gap: 12 }}>
                {services.map((s) => {
                  const selected = Number(form.service_category_id) === Number(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => setForm({ ...form, service_category_id: s.id })}
                      style={{
                        textAlign: 'left',
                        padding: 14,
                        borderRadius: 12,
                        background: selected ? 'rgba(183, 255, 53, 0.08)' : '#111512',
                        border: selected ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                        color: '#fff',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600 }}>{s.name}</span>
                        <span className="font-mono" style={{ color: '#B7FF35', fontWeight: 700 }}>
                          ₹{Number(s.base_price).toFixed(0)}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: '#A0A69F', marginTop: 6 }}>{s.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setStep(2)}>
                Continue to Problem Details
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>3. Describe Symptoms or Requests</h3>
            <div className="form-group">
              <label className="form-label">Vehicle Issue / Notes for Technician *</label>
              <textarea
                rows={4}
                className="form-control"
                placeholder="Describe any vibrations, dashboard warning lights, brake noise, or specific requests..."
                value={form.problem_description}
                onChange={(e) => setForm({ ...form, problem_description: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Priority Level</label>
              <select className="form-control" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="STANDARD">Standard Scheduled Service</option>
                <option value="URGENT">Urgent Priority Day</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>Back</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!form.problem_description.trim()) {
                    return showToast('Please describe the vehicle problem or service need.', 'error');
                  }
                  setStep(3);
                }}
              >
                Choose Date &amp; Time
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>4. Select Appointment Date &amp; Available Slot</h3>

            <div className="form-group" style={{ maxWidth: 280 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color="#B7FF35" /> Appointment Date *
              </label>
              <input
                type="date"
                min={todayStr}
                className="form-control"
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value, time_slot: '' })}
              />
            </div>

            <div>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Clock size={14} color="#B7FF35" /> Available Workshop Time Slots
              </label>
              {loadingSlots ? (
                <p style={{ color: '#A0A69F', fontSize: 13 }}>Checking day availability...</p>
              ) : (
                <div className="grid-4" style={{ gap: 10 }}>
                  {slots.map((slot) => {
                    const selected = form.time_slot === slot.time_slot;
                    return (
                      <button
                        type="button"
                        key={slot.time_slot}
                        disabled={!slot.available}
                        onClick={() => setForm({ ...form, time_slot: slot.time_slot })}
                        style={{
                          padding: '12px 10px',
                          borderRadius: 10,
                          border: selected ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                          background: !slot.available
                            ? '#0D100E'
                            : selected
                              ? 'rgba(183, 255, 53, 0.12)'
                              : '#111512',
                          color: !slot.available ? '#555' : selected ? '#B7FF35' : '#fff',
                          cursor: slot.available ? 'pointer' : 'not-allowed',
                          fontWeight: 600,
                          fontSize: 13
                        }}
                      >
                        {slot.time_slot}
                        <div style={{ fontSize: 11, fontWeight: 400, color: '#A0A69F', marginTop: 2 }}>
                          {slot.available ? `${3 - slot.booked_count} slots open` : 'Full'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(2)}>Back</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!form.time_slot) return showToast('Select an available time slot.', 'error');
                  setStep(4);
                }}
              >
                Review Booking
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>5. Review &amp; Confirm</h3>
            <div style={{ padding: 18, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'grid', gap: 10, fontSize: 14 }}>
              <div>Vehicle: <strong>{selectedVehicle?.year} {selectedVehicle?.make} {selectedVehicle?.model} ({selectedVehicle?.license_plate})</strong></div>
              <div>Service Package: <strong>{selectedService?.name}</strong></div>
              <div>Date &amp; Time: <strong>{form.appointment_date} at {form.time_slot}</strong></div>
              <div>Priority: <strong>{form.priority}</strong></div>
              <div>Reported Issue: <span style={{ color: '#A0A69F' }}>{form.problem_description}</span></div>
              <div style={{ paddingTop: 10, borderTop: '1px solid #292F2A', display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}>
                <span>Base Package (plus 8.5% tax at checkout)</span>
                <span className="font-mono" style={{ color: '#B7FF35' }}>₹{Number(selectedService?.base_price || 0).toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(3)}>Back</button>
              <button className="btn btn-primary btn-lg" onClick={handleConfirmAndProceedToPayment} disabled={submitting}>
                {submitting ? 'Confirming...' : 'Confirm & Proceed to Payment'}
              </button>
            </div>
          </div>
        )}

        {step === 5 && createdBooking && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: 19, fontWeight: 700 }}>Complete Payment</h3>
                <p style={{ fontSize: 13, color: '#A0A69F' }}>
                  Booking <span className="font-mono" style={{ color: '#B7FF35' }}>{createdBooking.booking_ref}</span> assigned to{' '}
                  <strong style={{ color: '#fff' }}>{createdBooking.mechanic_name || 'Workshop Specialist'}</strong>
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11.5, color: '#A0A69F' }}>Payable Total (incl. 8.5% tax)</div>
                <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#B7FF35' }}>
                  ₹{Number(createdBooking.invoice_total || createdBooking.base_price).toFixed(2)}
                </div>
              </div>
            </div>

            {/* COD & UPI Payment Options */}
            <div className="grid-2" style={{ gap: 12 }}>
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH_ON_SERVICE')}
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 12,
                  border: paymentMethod === 'CASH_ON_SERVICE' ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                  background: paymentMethod === 'CASH_ON_SERVICE' ? 'rgba(183, 255, 53, 0.1)' : '#111512',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <Banknote size={20} color="#B7FF35" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>COD — Cash on Service Center</div>
                  <div style={{ fontSize: 12, color: '#A0A69F' }}>Pay cash at the service center on your service day</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('UPI')}
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 12,
                  border: paymentMethod === 'UPI' ? '1.5px solid #B7FF35' : '1px solid #292F2A',
                  background: paymentMethod === 'UPI' ? 'rgba(183, 255, 53, 0.1)' : '#111512',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <Smartphone size={20} color="#B7FF35" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>UPI Payment</div>
                  <div style={{ fontSize: 12, color: '#A0A69F' }}>Scan UPI QR Code or pay via UPI ID</div>
                </div>
              </button>
            </div>

            {paymentMethod === 'CASH_ON_SERVICE' && (
              <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'flex', gap: 10 }}>
                <HelpCircle size={18} color="#E89548" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 13.5, color: '#A0A69F' }}>
                  <strong style={{ color: '#fff' }}>Cash on Service Center:</strong>{' '}
                  {paySettings?.cash_on_service_note || 'Pay directly in cash at the service center on the day of your service.'}
                </div>
              </div>
            )}

            {paymentMethod === 'UPI' && (
              <div style={{ padding: 16, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                    <Smartphone size={14} /> UPI ID &amp; Address
                  </button>
                </div>

                {upiSubOption === 'QR' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 8 }}>
                    {activeQrImage ? (
                      <img
                        src={activeQrImage}
                        alt="UPI QR Code"
                        style={{ maxWidth: 220, maxHeight: 220, borderRadius: 12, background: '#fff', padding: 6 }}
                      />
                    ) : (
                      <div style={{ fontSize: 13, color: '#A0A69F', textAlign: 'center', padding: 14 }}>
                        No UPI QR code uploaded yet. You can use the UPI ID tab or COD.
                      </div>
                    )}
                    {activeUpiId && (
                      <div className="font-mono" style={{ fontSize: 13, color: '#B7FF35' }}>
                        UPI ID: {activeUpiId}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 12, borderRadius: 10, background: '#171C18', border: '1px solid #292F2A' }}>
                      <div>
                        <div style={{ fontSize: 11, color: '#A0A69F' }}>{activeUpiAddress}</div>
                        <div className="font-mono" style={{ fontSize: 15, color: '#B7FF35', fontWeight: 600 }}>
                          {activeUpiId || 'Not configured yet'}
                        </div>
                      </div>
                      {activeUpiId && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyUpi}>
                          {copied ? <Check size={14} color="#B7FF35" /> : <Copy size={14} />}
                          {copied ? 'Copied' : 'Copy UPI ID'}
                        </button>
                      )}
                    </div>
                    {activeIdImage && (
                      <div style={{ textAlign: 'center' }}>
                        <img src={activeIdImage} alt="UPI ID" style={{ maxWidth: 240, maxHeight: 170, borderRadius: 10 }} />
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
              <button className="btn btn-primary btn-lg" onClick={handleCompletePayment} disabled={paying}>
                <CreditCard size={17} />
                {paying
                  ? 'Processing...'
                  : paymentMethod === 'CASH_ON_SERVICE'
                    ? `Confirm COD (₹${Number(createdBooking.invoice_total || createdBooking.base_price).toFixed(2)})`
                    : `Pay ₹${Number(createdBooking.invoice_total || createdBooking.base_price).toFixed(2)} via UPI`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
