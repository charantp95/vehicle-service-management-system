import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  User as UserIcon,
  X
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import InstallAppButton from '../components/InstallAppButton';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function DashboardLayout({ navItems, portalLabel, onGlobalSearch }) {
  const { user, logout, getDashboardHome } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api
      .get('/admin/notifications')
      .then((res) => setNotifications(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    if (onGlobalSearch) onGlobalSearch(e.target.value);
  };

  const profileRoute =
    user?.role === 'CUSTOMER'
      ? '/customer/profile'
      : user?.role === 'MECHANIC'
        ? '/mechanic/profile'
        : '/admin/users';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
        <div
          style={{
            padding: '20px 20px 18px',
            borderBottom: '1px solid #292F2A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <button
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '14px 16px 6px' }}>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#85D629'
            }}
          >
            {portalLabel}
          </span>
        </div>

        <nav style={{ flex: 1, padding: '8px 12px', overflowY: 'auto' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div
          style={{
            padding: 14,
            margin: 12,
            borderRadius: 14,
            background: '#171C18',
            border: '1px solid #292F2A'
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{user?.name}</div>
          <div style={{ fontSize: 11.5, color: '#A0A69F', marginBottom: 10 }}>{user?.email}</div>
          <button
            onClick={handleLogout}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <button
              className="btn btn-secondary btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <div style={{ position: 'relative', maxWidth: 360, width: '100%' }}>
              <Search
                size={15}
                color="#A0A69F"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 36, height: 38, fontSize: 13 }}
                placeholder="Search vehicles, bookings, invoices..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <InstallAppButton variant="secondary" size="sm" />
            {/* Notifications */}
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                style={{ position: 'relative', height: 38, width: 38, padding: 0 }}
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={16} />
                {notifications.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 7,
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: '#B7FF35'
                    }}
                  />
                )}
              </button>

              {notifOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 46,
                    width: 320,
                    padding: 14,
                    zIndex: 60
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>Live Telemetry Alerts</span>
                    <span className="badge badge-green">{notifications.length}</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p style={{ fontSize: 12.5, color: '#A0A69F', padding: '12px 0' }}>
                      No pending alerts right now.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: '#111512',
                            border: '1px solid #292F2A'
                          }}
                        >
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#B7FF35' }}>
                            {n.title}
                          </div>
                          <div style={{ fontSize: 12, color: '#A0A69F', marginTop: 2 }}>
                            {n.message}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                style={{ height: 38, gap: 8 }}
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: 'rgba(183, 255, 53, 0.16)',
                    color: '#B7FF35',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700
                  }}
                >
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <span style={{ fontSize: 13 }}>{user?.name?.split(' ')[0]}</span>
                <ChevronDown size={14} color="#A0A69F" />
              </button>

              {profileOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 46,
                    width: 210,
                    padding: 8,
                    zIndex: 60
                  }}
                >
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: '100%', justifyContent: 'flex-start' }}
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(getDashboardHome());
                    }}
                  >
                    Dashboard Overview
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: '100%', justifyContent: 'flex-start' }}
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(profileRoute);
                    }}
                  >
                    <UserIcon size={14} /> Account Settings
                  </button>
                  <div style={{ height: 1, background: '#292F2A', margin: '6px 0' }} />
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ width: '100%', justifyContent: 'flex-start', color: '#ff807d' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet context={{ globalSearch: searchQuery }} />
        </main>
      </div>
    </div>
  );
}
