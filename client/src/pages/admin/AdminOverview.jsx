import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  IndianRupee,
  TrendingUp,
  Users,
  Wrench
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { RevenueBarChart, BreakdownBars } from '../../components/AnalyticsCharts';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingState label="Loading command center analytics..." />;
  if (!data) return null;

  const { kpis, monthlyRevenueSeries, statusBreakdown, categoryBreakdown, recentBookings, recentCustomers } = data;

  const statCards = [
    { label: 'Total Customers', value: kpis.total_customers, icon: Users, accent: '#B7FF35' },
    { label: 'Total Vehicles', value: kpis.total_vehicles, icon: Car, accent: '#85D629' },
    { label: 'Master Mechanics', value: kpis.total_mechanics, icon: Wrench, accent: '#B7FF35' },
    { label: 'Total Bookings', value: kpis.total_bookings, icon: CalendarCheck, accent: '#FFFFFF' },
    { label: 'Pending Services', value: kpis.pending_services, icon: Clock, accent: '#E89548' },
    { label: 'Completed Services', value: kpis.completed_services, icon: CheckCircle2, accent: '#B7FF35' },
    { label: 'Monthly Revenue', value: `₹${Number(kpis.monthly_revenue || 0).toLocaleString('en-IN')}`, icon: TrendingUp, accent: '#B7FF35' },
    { label: 'Total Paid Revenue', value: `₹${Number(kpis.total_revenue || 0).toLocaleString('en-IN')}`, icon: IndianRupee, accent: '#85D629' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Command Center</h1>
          <p style={{ color: '#A0A69F', fontSize: 14 }}>
            Real-time telemetry across customers, vehicles, service days, and revenue.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/admin/bookings" className="btn btn-secondary">Manage Appointments</Link>
          <Link to="/admin/invoices" className="btn btn-primary">Billing &amp; Invoices</Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, color: '#A0A69F' }}>{c.label}</span>
                <Icon size={17} color={c.accent} />
              </div>
              <div className="font-display" style={{ fontSize: 27, fontWeight: 700, color: c.accent }}>
                {c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 600 }}>Revenue Analytics</h3>
              <p style={{ fontSize: 12.5, color: '#A0A69F' }}>Monthly paid invoice volume</p>
            </div>
            <span className="badge badge-orange">
              Unpaid: ₹{Number(kpis.unpaid_amount || 0).toFixed(2)}
            </span>
          </div>
          <RevenueBarChart data={monthlyRevenueSeries} />
        </div>

        <div className="card">
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>Service Statistics</h3>
            <p style={{ fontSize: 12.5, color: '#A0A69F' }}>Booking distribution by status &amp; category</p>
          </div>
          <BreakdownBars items={statusBreakdown} labelKey="status" valueKey="count" suffix=" jobs" />
          <div style={{ height: 1, background: '#292F2A', margin: '18px 0' }} />
          <BreakdownBars
            items={categoryBreakdown.slice(0, 4)}
            labelKey="name"
            valueKey="bookings_count"
            suffix=" bookings"
          />
        </div>
      </div>

      {/* Recent Bookings & Customers */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>Recent Bookings</h3>
            <Link to="/admin/bookings" style={{ fontSize: 13, color: '#B7FF35' }}>View All &rarr;</Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Customer / Vehicle</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="font-mono" style={{ color: '#B7FF35', fontSize: 12 }}>{b.booking_ref}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{b.customer_name}</div>
                      <div style={{ fontSize: 12, color: '#A0A69F' }}>{b.make} {b.model} &bull; {b.service_name}</div>
                    </td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: 17, fontWeight: 600 }}>Recent Customers</h3>
            <Link to="/admin/customers" style={{ fontSize: 13, color: '#B7FF35' }}>Manage &rarr;</Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>City</th>
                  <th>Vehicles</th>
                </tr>
              </thead>
              <tbody>
                {recentCustomers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: '#A0A69F' }}>{c.email}</div>
                    </td>
                    <td style={{ color: '#A0A69F' }}>{c.city || '—'}</td>
                    <td className="font-mono" style={{ color: '#B7FF35' }}>{c.vehicle_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
