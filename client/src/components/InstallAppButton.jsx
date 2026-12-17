import { useEffect, useState } from 'react';
import { CheckCircle2, Download, MonitorSmartphone } from 'lucide-react';
import { Modal } from './Modal';

export default function InstallAppButton({ variant = 'secondary', size = 'sm' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone) setInstalled(true);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setHelpOpen(true);
  };

  if (installed) {
    return (
      <span className="badge badge-green" style={{ fontSize: 12 }}>
        <CheckCircle2 size={13} /> App Installed
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''}`}
        title="Install ApexDrive App or Create Desktop/Mobile Shortcut"
      >
        <Download size={15} /> Install App
      </button>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Install ApexDrive App & Shortcut"
        subtitle="Use Chrome or Edge to install ApexDrive like a native desktop or mobile app."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A' }}>
            <img src="/icon-192.png" alt="ApexDrive App Icon" style={{ width: 52, height: 52, borderRadius: 12 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>ApexDrive Auto Care OS</div>
              <div style={{ fontSize: 12.5, color: '#A0A69F' }}>Standalone App &bull; Desktop &amp; Mobile</div>
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', fontSize: 13.5, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: '#B7FF35' }}>
              <MonitorSmartphone size={16} /> Chrome / Edge Desktop
            </div>
            <div>1. Click the <strong>Install</strong> icon on the right side of the Chrome address bar, OR</div>
            <div>2. Click Chrome menu (<strong>&#8942;</strong>) &rarr; <strong>Cast, save, and share</strong> &rarr; <strong>Install page as app...</strong> (or <strong>Create shortcut...</strong>).</div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: '#111512', border: '1px solid #292F2A', fontSize: 13.5, display: 'grid', gap: 6 }}>
            <div style={{ fontWeight: 600, color: '#E89548' }}>Android Chrome</div>
            <div>Tap Chrome menu (<strong>&#8942;</strong>) &rarr; <strong>Add to Home screen</strong> &rarr; <strong>Install</strong>.</div>
          </div>
        </div>
      </Modal>
    </>
  );
}
