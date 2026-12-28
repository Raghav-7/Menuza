import { Suspense, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useBusiness } from '../auth/BusinessProvider';
import { Brand } from '../components/Brand';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { PageLoader } from '../components/States';
import { useToast } from '../components/Toast';
import { errorMessage } from '../services/api';
import { useApi } from '../services/ApiProvider';
import '../styles/owner.css';
import { menuPath } from '../utils/links';

const LINKS = [
  { to: '/dashboard', label: 'Overview', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4Z' },
  { to: '/dashboard/menu', label: 'Menu', icon: 'M5 4h14v16H5ZM9 9h6M9 13h6' },
  { to: '/dashboard/categories', label: 'Categories', icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/dashboard/qr', label: 'QR codes', icon: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z' },
  { to: '/dashboard/analytics', label: 'Analytics', icon: 'M5 20v-7M12 20V5M19 20v-10' },
  { to: '/dashboard/settings', label: 'Settings', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
];

export default function DashboardLayout() {
  const api = useApi();
  const notify = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { business } = useBusiness();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const signOut = async () => {
    try {
      await api.auth.signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  return (
    <div className="owner-shell">
      <a className="skip-link" href="#content">Skip to content</a>
      <aside className="owner-side">
        <div className="owner-brand"><Brand light /></div>
        <nav aria-label="Dashboard">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/dashboard'}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={link.icon} /></svg>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="owner-main">
        <DemoBanner />
        <header className="owner-top">
          <div className="owner-restaurant">
            <strong>{business.name}</strong>
            <span className={`badge ${business.status === 'published' ? '' : 'badge-off'}`}>{business.status === 'published' ? 'Published' : 'Draft'}</span>
          </div>
          <div className="owner-top-actions">
            <a className="btn btn-secondary" href={menuPath(business.slug)} target="_blank" rel="noopener">
              {business.status === 'published' ? 'View menu' : 'Preview menu'}
            </a>
            <Button variant="quiet" onClick={() => void signOut()}>Sign out</Button>
          </div>
        </header>
        <main id="content" className="owner-content" tabIndex={-1}>
          <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}
