import { useBusiness } from '../auth/BusinessProvider';
import { menuPath } from '../utils/links';
import { WorkspaceShell, type ShellLink } from './WorkspaceShell';

const LINKS: ShellLink[] = [
  { to: '/dashboard', label: 'Overview', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4Z' },
  { to: '/dashboard/menu', label: 'Menu', icon: 'M5 4h14v16H5ZM9 9h6M9 13h6' },
  { to: '/dashboard/categories', label: 'Categories', icon: 'M4 6h16M4 12h16M4 18h10', under: '/dashboard/menu' },
  { to: '/dashboard/combos', label: 'Combos', icon: 'M4 4h11v11H4ZM9 19h11V8', under: '/dashboard/menu' },
  { to: '/dashboard/qr', label: 'QR codes', icon: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2h-2ZM18 18h2v2h-2Z' },
  { to: '/dashboard/analytics', label: 'Analytics', icon: 'M5 20v-7M12 20V5M19 20v-10' },
  { to: '/dashboard/settings', label: 'Settings', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
];

export default function DashboardLayout() {
  const { business } = useBusiness();
  const live = business.status === 'published' && !business.suspended;
  return (
    <WorkspaceShell
      label="Dashboard" links={LINKS}
      title={(
        <>
          <strong>{business.name}</strong>
          <span className={`badge ${live ? '' : 'badge-off'}`}>{business.suspended ? 'Paused' : live ? 'Published' : 'Draft'}</span>
        </>
      )}
      actions={<a className="btn btn-secondary" href={menuPath(business.slug)} target="_blank" rel="noopener">{live ? 'View menu' : 'Preview menu'}</a>}
      notice={business.suspended && (
        <p className="paused-notice" role="note"><strong>Your menu is paused.</strong> Customers cannot see it now. You can still change it here. Please contact Menuza to switch it on again.</p>
      )}
    />
  );
}
