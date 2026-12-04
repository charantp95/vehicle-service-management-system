import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock, Star, Wrench } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState, EmptyState } from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

export default function MechanicOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/mechanics/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingState />;
  if (!data) return null;

  const { stats, jobs } = data;
  const activeJobs = jobs.filter((j) => !['Completed', 'Cancelled'].includes(j.status));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Technician Day Overview</h1>
          <p style={{ color: '#A0A69F', fontSize: 14 }}>
            Your active vehicle assignments, inspection logs, and customer rating.
          </p>
        </div>
        <Link to="/mechanic/jobs" className="btn btn-primary">
          <Wrench size={16} /> Open Job Queue
        </Link>
      </div>

      <div className="grid-stats">
        {[
          { label: 'Active Jobs', value: stats.active_jobs, icon: ClipboardList, color: '#E89548' },
          { label: 'Today Schedule', value: stats.today_jobs, icon: Clock, color: '#B7FF35' },
          { label: 'Completed Jobs', value: stats.completed_jobs, icon: CheckCircle2, color: '#85D629' },
          { label: 'Avg Customer Rating', value: `${stats.avg_rating} ★`, icon: Star, color: '#B7FF35' }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 13, color: '#A0A69F' }}>{card.label}</span>
                <Icon size={18} color={card.color} />
              </div>
              <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>{card.value}</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 17, fontWeight: 600 }}>Active Day Queue ({activeJobs.length})</h3>
          <Link to="/mechanic/jobs" style={{ fontSize: 13, color: '#B7FF35', fontWeight: 600 }}>
            Manage All Jobs &rarr;
          </Link>
        </div>

        {activeJobs.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="All assigned jobs completed"
            description="No pending vehicles in your queue for the day right now."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Vehicle</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Schedule</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeJobs.map((j) => (
                  <tr key={j.id}>
                    <td className="font-mono" style={{ color: '#B7FF35', fontWeight: 600 }}>{j.booking_ref}</td>
                    <td>
                      <div>{j.year} {j.make} {j.model}</div>
                      <div className="font-mono" style={{ fontSize: 11.5, color: '#A0A69F' }}>{j.license_plate}</div>
                    </td>
                    <td>
                      <div>{j.customer_name}</div>
                      <div style={{ fontSize: 12, color: '#A0A69F' }}>{j.customer_phone}</div>
                    </td>
                    <td>{j.service_name}</td>
                    <td>{String(j.appointment_date).slice(0, 10)} &bull; {j.time_slot}</td>
                    <td><StatusBadge status={j.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
