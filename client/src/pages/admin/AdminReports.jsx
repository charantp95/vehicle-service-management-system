import { useEffect, useState } from 'react';
import { BarChart3, Star } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/EmptyState';
import { RevenueBarChart, BreakdownBars } from '../../components/AnalyticsCharts';
import StatusBadge from '../../components/StatusBadge';

export default function AdminReports() {
  const [analytics, setAnalytics] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([api.get('/admin/dashboard'), api.get('/reviews')])
      .then(([aRes, rRes]) => {
        setAnalytics(aRes.data.data);
        setReviews(rRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingState />;
  if (!analytics) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={22} color="#B7FF35" /> Reports &amp; Workshop Intelligence
        </h1>
        <p style={{ color: '#A0A69F', fontSize: 13.5 }}>
          Revenue by service category, technician output, and verified customer satisfaction.
        </p>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>Monthly Paid Revenue</h3>
          <RevenueBarChart data={analytics.monthlyRevenueSeries} />
        </div>
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>Revenue by Service Category</h3>
          <BreakdownBars items={analytics.categoryBreakdown} labelKey="name" valueKey="revenue" suffix="$" />
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>Technician Performance Leaderboard</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mechanic</th>
                <th>Specialization</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Completed</th>
                <th>Avg Rating</th>
              </tr>
            </thead>
            <tbody>
              {analytics.mechanicPerformance.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td style={{ color: '#A0A69F' }}>{m.specialization}</td>
                  <td><StatusBadge status={m.availability_status} /></td>
                  <td className="font-mono">{m.assigned_count}</td>
                  <td className="font-mono" style={{ color: '#B7FF35', fontWeight: 700 }}>{m.completed_count}</td>
                  <td className="font-mono" style={{ color: '#B7FF35' }}>{m.avg_rating} ★</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>Customer Reviews ({reviews.length})</h3>
        <div className="grid-3">
          {reviews.map((r) => (
            <div key={r.id} style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="font-mono" style={{ fontSize: 12, color: '#B7FF35' }}>{r.booking_ref}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#B7FF35' }}>
                  <Star size={13} fill="#B7FF35" /> {r.rating}/5
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{r.title || r.service_name}</div>
              <p style={{ fontSize: 13, color: '#A0A69F', marginTop: 6 }}>"{r.comment}"</p>
              <div style={{ fontSize: 12, color: '#85D629', marginTop: 10 }}>
                {r.customer_name} &bull; Tech: {r.mechanic_name || 'Workshop'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
