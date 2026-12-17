import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Disc,
  Droplets,
  Gauge,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Wind,
  Wrench,
  Zap
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import HeroCarVisual from '../components/HeroCarVisual';
import InstallAppButton from '../components/InstallAppButton';
import serviceBayImg from '../assets/service-bay.jpg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

const ICON_MAP = {
  Activity,
  Droplets,
  Disc,
  Zap,
  Compass,
  Gauge,
  Wind,
  ShieldCheck,
  Wrench
};

export default function LandingPage() {
  const { user, getDashboardHome } = useAuth();
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [contactForm, setContactForm] = useState({ name: '', email: '', vehicle: '', message: '' });

  useEffect(() => {
    api
      .get('/services')
      .then((res) => setServices(res.data.data || []))
      .catch(() => {});
    api
      .get('/reviews/public')
      .then((res) => setReviews(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    showToast('Concierge inquiry received. Our service advisor will reach out within 30 minutes.');
    setContactForm({ name: '', email: '', vehicle: '', message: '' });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#090B0A', color: '#FFFFFF' }}>
      {/* Top Navbar */}
      <header
        className="glass-surface"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          borderTop: 'none',
          borderLeft: 'none',
          borderRight: 'none'
        }}
      >
        <div
          className="container"
          style={{
            height: 76,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20
          }}
        >
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 28,
              fontSize: 14,
              color: '#A0A69F'
            }}
            className="hide-mobile"
          >
            <a href="#about" style={{ transition: 'color 0.2s' }}>About</a>
            <a href="#services">Services</a>
            <a href="#why-us">Why Us</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#testimonials">Reviews</a>
            <a href="#contact">Contact</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <InstallAppButton variant="secondary" size="md" />
            {user ? (
              <Link to={getDashboardHome()} className="btn btn-primary">
                Open {user.role.charAt(0) + user.role.slice(1).toLowerCase()} Portal
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Book a Service
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ padding: '72px 0 84px', position: 'relative', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            top: -120,
            right: '10%',
            width: 520,
            height: 520,
            background: 'radial-gradient(circle, rgba(183,255,53,0.12) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 48,
              alignItems: 'center'
            }}
          >
            <div>
              <div className="badge badge-green" style={{ marginBottom: 18 }}>
                <Sparkles size={13} /> Next-Gen Automotive Service OS
              </div>
              <h1
                style={{
                  fontSize: 'clamp(2.4rem, 5vw, 3.9rem)',
                  lineHeight: 1.06,
                  fontWeight: 700,
                  marginBottom: 20
                }}
              >
                Your Vehicle Deserves{' '}
                <span style={{ color: '#B7FF35' }}>Better Care.</span>
              </h1>
              <p
                style={{
                  fontSize: 17,
                  color: '#A0A69F',
                  maxWidth: 540,
                  marginBottom: 30,
                  lineHeight: 1.65
                }}
              >
                Telemetry-guided diagnostics, certified master technicians, live repair tracking,
                and transparent automated billing—all unified inside one luxury automotive platform.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 38 }}>
                <Link
                  to={user?.role === 'CUSTOMER' ? '/customer/book' : '/register'}
                  className="btn btn-primary btn-lg"
                >
                  Book a Service <ArrowRight size={18} />
                </Link>
                <a href="#services" className="btn btn-secondary btn-lg">
                  Explore Services
                </a>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32 }}>
                <div>
                  <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                    18,400<span style={{ color: '#B7FF35' }}>+</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#A0A69F' }}>Vehicles Serviced</div>
                </div>
                <div>
                  <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                    4.96<span style={{ color: '#E89548' }}>★</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#A0A69F' }}>Verified Rating</div>
                </div>
                <div>
                  <div className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                    24<span style={{ color: '#B7FF35' }}>mo</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#A0A69F' }}>Parts &amp; Labour Warranty</div>
                </div>
              </div>
            </div>

            <HeroCarVisual />
          </div>
        </div>
      </section>

      {/* About Us */}
      <section id="about" style={{ padding: '80px 0', background: '#111512', borderTop: '1px solid #292F2A', borderBottom: '1px solid #292F2A' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 44,
              alignItems: 'center'
            }}
          >
            <div style={{ position: 'relative' }}>
              <img
                src={serviceBayImg}
                alt="ApexDrive precision diagnostics workshop"
                style={{
                  width: '100%',
                  borderRadius: 20,
                  border: '1px solid #292F2A',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
                  display: 'block'
                }}
              />
              <div
                className="glass-surface"
                style={{
                  position: 'absolute',
                  bottom: 18,
                  left: 18,
                  padding: '12px 16px',
                  borderRadius: 12
                }}
              >
                <div style={{ fontSize: 11, color: '#B7FF35', fontWeight: 600, textTransform: 'uppercase' }}>
                  ISO-Certified Precision Service Days
                </div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>EV, Hybrid &amp; Performance Specialists</div>
              </div>
            </div>

            <div>
              <span className="badge badge-orange" style={{ marginBottom: 14 }}>
                About ApexDrive
              </span>
              <h2 style={{ fontSize: 34, fontWeight: 700, marginBottom: 16 }}>
                Engineering-First Automotive Care Without Guesswork.
              </h2>
              <p style={{ color: '#A0A69F', marginBottom: 20, lineHeight: 1.7 }}>
                Traditional workshops keep drivers in the dark. ApexDrive fuses OEM-level telemetry
                diagnostics with real-time day-by-day visibility—letting you monitor every inspection note,
                part replacement, and technician sign-off directly from your portal.
              </p>
              <div style={{ display: 'grid', gap: 12 }}>
                {[
                  'Direct digital inspection logs & spare parts provenance',
                  'ASE & SAE High-Voltage certified master technicians',
                  'Zero hidden fees with itemized automated tax invoicing'
                ].map((point) => (
                  <div key={point} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle2 size={18} color="#B7FF35" />
                    <span style={{ fontSize: 14.5 }}>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Services */}
      <section id="services" style={{ padding: '88px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 48px' }}>
            <span className="badge badge-green" style={{ marginBottom: 12 }}>Our Services</span>
            <h2 style={{ fontSize: 36, fontWeight: 700, marginBottom: 12 }}>
              Precision Packages for Every Drivetrain
            </h2>
            <p style={{ color: '#A0A69F' }}>
              Live service catalog synchronized directly with our workshop scheduling engine.
            </p>
          </div>

          <div className="grid-4">
            {services.map((svc) => {
              const Icon = ICON_MAP[svc.icon_name] || Wrench;
              return (
                <div key={svc.id} className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: 'rgba(183, 255, 53, 0.1)',
                        border: '1px solid rgba(183, 255, 53, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon size={20} color="#B7FF35" />
                    </div>
                    <span className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#B7FF35' }}>
                      ₹{Number(svc.base_price).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 600 }}>{svc.name}</h3>
                  <p style={{ fontSize: 13.5, color: '#A0A69F', flex: 1 }}>{svc.description}</p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 12,
                      borderTop: '1px solid #292F2A',
                      fontSize: 12.5,
                      color: '#A0A69F'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={14} color="#E89548" /> ~{svc.estimated_duration_mins} mins
                    </span>
                    <Link
                      to={user?.role === 'CUSTOMER' ? '/customer/book' : '/login'}
                      style={{ color: '#B7FF35', fontWeight: 600 }}
                    >
                      Book Now &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="why-us" style={{ padding: '80px 0', background: '#111512', borderTop: '1px solid #292F2A', borderBottom: '1px solid #292F2A' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 48px' }}>
            <span className="badge badge-orange" style={{ marginBottom: 12 }}>Why Choose ApexDrive</span>
            <h2 style={{ fontSize: 34, fontWeight: 700 }}>Built Like Modern Telemetry Software</h2>
          </div>
          <div className="grid-3">
            {[
              {
                icon: Cpu,
                title: 'OEM-Grade Telemetry',
                desc: 'Deep factory-level ECU diagnostics across European, Japanese, and EV platforms.'
              },
              {
                icon: ShieldCheck,
                title: '24-Month Warranty',
                desc: 'Every genuine OEM spare part and labour hour is backed by our ironclad guarantee.'
              },
              {
                icon: Gauge,
                title: 'Live 6-Stage Tracking',
                desc: 'Follow your vehicle from Pending and Inspection right through Quality Check and Completion.'
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card">
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      background: 'rgba(232, 149, 72, 0.12)',
                      border: '1px solid rgba(232, 149, 72, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 16
                    }}
                  >
                    <Icon size={21} color="#E89548" />
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ fontSize: 14, color: '#A0A69F' }}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" style={{ padding: '84px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 48px' }}>
            <span className="badge badge-green" style={{ marginBottom: 12 }}>Workflow</span>
            <h2 style={{ fontSize: 34, fontWeight: 700 }}>How It Works</h2>
          </div>

          <div className="grid-4">
            {[
              { step: '01', title: 'Add Your Vehicle', desc: 'Register your vehicle specs, VIN, and mileage in seconds.' },
              { step: '02', title: 'Pick Service & Slot', desc: 'Select a category, describe symptoms, and lock a real-time day slot.' },
              { step: '03', title: 'Live Day Progress', desc: 'Track inspection notes, assigned mechanic updates, and parts used.' },
              { step: '04', title: 'Digital Invoice & Drive', desc: 'Review itemized billing, pay securely online, and download receipts.' }
            ].map((s) => (
              <div key={s.step} className="card">
                <div className="font-mono" style={{ fontSize: 28, fontWeight: 700, color: '#B7FF35', marginBottom: 12 }}>
                  {s.step}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ fontSize: 13.5, color: '#A0A69F' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section id="testimonials" style={{ padding: '80px 0', background: '#111512', borderTop: '1px solid #292F2A', borderBottom: '1px solid #292F2A' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 44px' }}>
            <span className="badge badge-green" style={{ marginBottom: 12 }}>Verified Owners</span>
            <h2 style={{ fontSize: 34, fontWeight: 700 }}>Trusted by Discerning Drivers</h2>
          </div>

          <div className="grid-3">
            {reviews.map((rev) => (
              <div key={rev.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} size={15} fill="#B7FF35" color="#B7FF35" />
                  ))}
                </div>
                {rev.title && <div style={{ fontWeight: 600, fontSize: 15.5 }}>{rev.title}</div>}
                <p style={{ fontSize: 14, color: '#A0A69F', flex: 1 }}>"{rev.comment}"</p>
                <div style={{ paddingTop: 12, borderTop: '1px solid #292F2A', fontSize: 13 }}>
                  <div style={{ fontWeight: 600 }}>{rev.customer_name}</div>
                  <div style={{ color: '#85D629', fontSize: 12 }}>
                    {rev.year} {rev.make} {rev.model} &bull; {rev.service_name}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" style={{ padding: '84px 0' }}>
        <div className="container">
          <div className="grid-2" style={{ gap: 36, alignItems: 'start' }}>
            <div>
              <span className="badge badge-orange" style={{ marginBottom: 14 }}>Concierge Support</span>
              <h2 style={{ fontSize: 34, fontWeight: 700, marginBottom: 14 }}>
                Need Fleet Onboarding or Urgent Diagnostics?
              </h2>
              <p style={{ color: '#A0A69F', marginBottom: 28 }}>
                Speak directly with an ApexDrive service engineer or visit our flagship telemetry facility.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <MapPin size={18} color="#B7FF35" />
                  <span>500 Telemetry Way, Design District, San Francisco, CA</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Phone size={18} color="#B7FF35" />
                  <span>+1 (415) 890-1000 &bull; Mon–Sat 08:00–19:00</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Mail size={18} color="#B7FF35" />
                  <span>concierge@apexdrive.io</span>
                </div>
              </div>
            </div>

            <form className="card" onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-control"
                    required
                    placeholder="Alex Morgan"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    placeholder="alex@domain.com"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Make &amp; Model</label>
                <input
                  className="form-control"
                  placeholder="e.g. 2024 Porsche Taycan"
                  value={contactForm.vehicle}
                  onChange={(e) => setContactForm({ ...contactForm, vehicle: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea
                  rows={3}
                  className="form-control"
                  required
                  placeholder="Tell us what your vehicle needs..."
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Send Inquiry <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: '#111512', borderTop: '1px solid #292F2A', padding: '40px 0' }}>
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20
          }}
        >
          <BrandLogo size="sm" />
          <div style={{ display: 'flex', gap: 22, fontSize: 13.5, color: '#A0A69F' }}>
            <a href="#services">Services</a>
            <Link to="/login">Customer Login</Link>
            <Link to="/login">Mechanic Portal</Link>
            <Link to="/login">Admin Console</Link>
          </div>
          <div style={{ fontSize: 12.5, color: '#A0A69F' }}>
            &copy; {new Date().getFullYear()} ApexDrive Auto Care OS. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
