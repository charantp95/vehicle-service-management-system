import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Car, CheckCircle2, Clock, CreditCard, Wrench } from 'lucide-react';
import api from '../../services/api';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import BookingTimeline from '../../components/BookingTimeline';
import { useToast } from '../../context/ToastContext';

export default function CustomerOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/customers/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingState />;
  if (!data) return null;

  const { stats, activeBookings, vehicles } = data;
  const latestBooking = activeBookings[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Garage Overview</h1>
          <p style={{ color: '#A0A69F', fontSize: 14 }}>
            Track your registered vehicles, live service progress, and billing.
          </p>
        </div>
        <Link to="/customer/book" className="btn btn-primary">
          <CalendarPlus size={16} /> Book New Service
        </Link>
      </div>

      {/* Stats */}
      <div className="grid-stats">
        {[
          { label: 'Registered Vehicles', value: stats.vehicles, icon: Car, color: '#B7FF35' },
          { label: 'Active Services', value: stats.active_bookings, icon: Clock, color: '#E89548' },
          { label: 'Completed Visits', value: stats.completed_bookings, icon: CheckCircle2, color: '#85D629' },
          { label: 'Total Spent', value: `₹${stats.total_spent.toFixed(2)}`, icon: CreditCard, color: '#B7FF35' }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: '#A0A69F' }}>{card.label}</span>
                <Icon size={18} color={card.color} />
              </div>
              <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Service Tracker */}
      {latestBooking ? (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: '#A0A69F', textTransform: 'uppercase' }}>
                Latest Service Telemetry
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>
                {latestBooking.year} {latestBooking.make} {latestBooking.model} &bull;{' '}
                <span className="font-mono" style={{ color: '#B7FF35' }}>{latestBooking.booking_ref}</span>
              </h3>
            </div>
            <StatusBadge status={latestBooking.status} />
          </div>
          <BookingTimeline status={latestBooking.status} />
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 13, color: '#A0A69F' }}>
            <span>Package: <strong style={{ color: '#fff' }}>{latestBooking.service_name}</strong></span>
            <span>Appointment: <strong style={{ color: '#fff' }}>{String(latestBooking.appointment_date).slice(0, 10)} at {latestBooking.time_slot}</strong></span>
            <span>Mechanic: <strong style={{ color: '#fff' }}>{latestBooking.mechanic_name || 'Assigning specialist'}</strong></span>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Wrench}
          title="No service bookings yet"
          description="Schedule your first telemetry checkup or maintenance package in under 60 seconds."
          action={<Link to="/customer/book" className="btn btn-primary">Book a Service</Link>}
        />
      )}

      {/* Vehicles Strip */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 17, fontWeight: 600 }}>Your Garage ({vehicles.length})</h3>
          <Link to="/customer/vehicles" style={{ fontSize: 13, color: '#B7FF35', fontWeight: 600 }}>
            Manage Vehicles &rarr;
          </Link>
        </div>
        {vehicles.length === 0 ? (
          <p style={{ color: '#A0A69F', fontSize: 13.5 }}>No vehicles registered yet.</p>
        ) : (
          <div className="grid-3">
            {vehicles.map((v) => (
              <div
                key={v.id}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#111512',
                  border: '1px solid #292F2A'
                }}
              >
                <div style={{ fontWeight: 600 }}>{v.year} {v.make} {v.model}</div>
                <div className="font-mono" style={{ fontSize: 12, color: '#B7FF35', marginTop: 4 }}>
                  {v.license_plate}
                </div>
                <div style={{ fontSize: 12, color: '#A0A69F', marginTop: 6 }}>
                  {v.fuel_type} &bull; {Number(v.mileage).toLocaleString()} mi
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
