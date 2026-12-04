import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Wrench } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';

export default function BookServicePage() {
  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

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
    Promise.all([api.get('/vehicles'), api.get('/services')])
      .then(([vRes, sRes]) => {
        const vList = vRes.data.data || [];
        const sList = sRes.data.data || [];
        setVehicles(vList);
        setServices(sList);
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

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', form);
      setConfirmedBooking(data.data);
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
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

  if (confirmedBooking) {
    return (
      <div className="card" style={{ maxWidth: 640, margin: '20px auto', textAlign: 'center', padding: 36 }}>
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
        <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>Service Booking Received!</h2>
        <p style={{ color: '#A0A69F', marginBottom: 22 }}>
          Save your reference number below to track your vehicle through our 6-stage workshop workflow.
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
          {confirmedBooking.booking_ref}
        </div>
        <div style={{ textAlign: 'left', padding: 16, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', marginBottom: 24, fontSize: 13.5, display: 'grid', gap: 8 }}>
          <div>Vehicle: <strong>{confirmedBooking.year} {confirmedBooking.make} {confirmedBooking.model} ({confirmedBooking.license_plate})</strong></div>
          <div>Service: <strong>{confirmedBooking.service_name}</strong></div>
          <div>Schedule: <strong>{String(confirmedBooking.appointment_date).slice(0, 10)} at {confirmedBooking.time_slot}</strong></div>
          <div>Estimated Base Cost: <strong style={{ color: '#B7FF35' }}>₹{Number(confirmedBooking.base_price).toFixed(2)}</strong></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <Link to="/customer/bookings" className="btn btn-primary">Track Service Progress</Link>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setConfirmedBooking(null);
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
    <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>Book Vehicle Service</h1>
        <p style={{ color: '#A0A69F', fontSize: 14 }}>
          Follow the guided workflow to reserve a dedicated day and master technician.
        </p>
      </div>

      {/* Stepper */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, padding: 16 }}>
        {[
          { num: 1, title: 'Vehicle & Service' },
          { num: 2, title: 'Problem Details' },
          { num: 3, title: 'Date & Time Slot' },
          { num: 4, title: 'Review & Confirm' }
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div
              key={s.num}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 10,
                background: active ? 'rgba(183, 255, 53, 0.1)' : 'transparent',
                border: active ? '1px solid rgba(183, 255, 53, 0.35)' : '1px solid transparent'
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: done || active ? '#B7FF35' : '#111512',
                  color: done || active ? '#090B0A' : '#A0A69F',
                  border: '1px solid #292F2A',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 700
                }}
              >
                {s.num}
              </div>
              <span style={{ fontSize: 12.5, fontWeight: active ? 600 : 400, color: active ? '#fff' : '#A0A69F' }}>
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
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>5. Confirm Booking Summary</h3>
            <div style={{ padding: 18, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', display: 'grid', gap: 10, fontSize: 14 }}>
              <div>Vehicle: <strong>{selectedVehicle?.year} {selectedVehicle?.make} {selectedVehicle?.model} ({selectedVehicle?.license_plate})</strong></div>
              <div>Service Package: <strong>{selectedService?.name}</strong></div>
              <div>Date &amp; Time: <strong>{form.appointment_date} at {form.time_slot}</strong></div>
              <div>Priority: <strong>{form.priority}</strong></div>
              <div>Reported Issue: <span style={{ color: '#A0A69F' }}>{form.problem_description}</span></div>
              <div style={{ paddingTop: 10, borderTop: '1px solid #292F2A', display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}>
                <span>Estimated Base Package</span>
                <span className="font-mono" style={{ color: '#B7FF35' }}>₹{Number(selectedService?.base_price || 0).toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(3)}>Back</button>
              <button className="btn btn-primary btn-lg" onClick={handleConfirm} disabled={submitting}>
                {submitting ? 'Confirming...' : 'Confirm & Generate Reference'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
