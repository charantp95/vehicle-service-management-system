import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Mail } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@apexdrive.io', password: 'Password@123' },
  { label: 'Customer', email: 'liam@client.io', password: 'Password@123' },
  { label: 'Mechanic', email: 'marcus@apexdrive.io', password: 'Password@123' }
];

export default function LoginPage() {
  const { login, getDashboardHome } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      showToast(`Welcome back, ${loggedUser.name}`);
      navigate(getDashboardHome(loggedUser.role), { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top right, rgba(183,255,53,0.1), #090B0A 55%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
    >
      <div style={{ marginBottom: 28 }}>
        <Link to="/">
          <BrandLogo />
        </Link>
      </div>

      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 30 }}>
        <h1 style={{ fontSize: 25, fontWeight: 700, marginBottom: 6 }}>Sign In to ApexDrive</h1>
        <p style={{ fontSize: 13.5, color: '#A0A69F', marginBottom: 22 }}>
          Access your Customer, Mechanic, or Admin workspace.
        </p>

        {/* Quick Demo Access */}
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: '#111512',
            border: '1px solid #292F2A',
            marginBottom: 22
          }}
        >
          <div style={{ fontSize: 11.5, color: '#A0A69F', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <KeyRound size={13} color="#B7FF35" /> Quick Demo Credentials (Password@123)
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#A0A69F"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="email"
                required
                className="form-control"
                style={{ paddingLeft: 38 }}
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                color="#A0A69F"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="password"
                required
                className="form-control"
                style={{ paddingLeft: 38 }}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Authenticating...' : 'Sign In'}
            <ArrowRight size={17} />
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13.5, color: '#A0A69F' }}>
          New vehicle owner?{' '}
          <Link to="/register" style={{ color: '#B7FF35', fontWeight: 600 }}>
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
