import { useCallback } from 'react';
import { useBusiness } from '../auth/BusinessProvider';
import { Button, LinkButton } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { SetupChecklist, type SetupStep } from '../components/owner/SetupChecklist';
import { Figure } from '../components/Figure';
import { PageHero } from '../components/PageHero';
import { ErrorState, ListLoader } from '../components/States';
import { useLoad } from '../hooks/useLoad';
import { usePageTitle } from '../hooks/usePageTitle';
import { useApi } from '../services/ApiProvider';
import '../styles/owner-pages.css';
import { menuPath } from '../utils/links';

export default function OverviewPage() {
  usePageTitle('Overview');
  const api = useApi();
  const { business } = useBusiness();
  const menu = useLoad(useCallback(async () => {
    const [categories, items] = await Promise.all([api.menu.listCategories(business.id), api.menu.listItems(business.id)]);
    const available = items.filter((item) => item.available).length;
    return { categories: categories.length, items: items.length, available, soldOut: items.length - available, noTamil: items.filter((item) => !item.nameTa).length };
  }, [api, business.id]));
  const activity = useLoad(useCallback(() => api.analytics.summary(business.id, null), [api, business.id]));

  const steps: SetupStep[] = menu.data ? [
    { label: 'Add a category', detail: 'Group your dishes, like Tiffin or Beverages.', to: '/dashboard/categories', done: menu.data.categories > 0 },
    { label: 'Add a dish', detail: 'A name and a price are enough to start.', to: '/dashboard/menu?add=1', done: menu.data.items > 0 },
    { label: 'Publish your menu', detail: 'Customers can see it only after you publish.', to: '/dashboard/settings', done: business.status === 'published' },
    // Printing cannot be seen from here, but a customer opening the menu can.
    { label: 'Get your QR code', detail: 'Print it for your tables. This is ticked when the first customer opens your menu.', to: '/dashboard/qr', done: (activity.data?.menuOpens ?? 0) > 0 },
  ] : [];
  // Without the activity figures the last step is unknown, so it does not bring the list back by itself.
  const toDo = steps.some((step, index) => !step.done && (index < 3 || activity.data));

  return (
    <>
      <PageHero overline={`Menuza / ${business.name}`} title="Overview">Your menu, beautifully managed.</PageHero>
      {menu.error && <ErrorState message={menu.error} onRetry={menu.reload} />}
      {!menu.data && !menu.error && <ListLoader rows={3} />}
      {menu.data && (
        <>
          {toDo && <SetupChecklist steps={steps} />}
          <nav className="quick-actions" aria-label="Quick actions">
            <LinkButton variant="primary" to="/dashboard/menu?add=1">Add a dish</LinkButton>
            <LinkButton to="/dashboard/menu?show=available">Mark sold out</LinkButton>
            <LinkButton to="/dashboard/qr">QR codes</LinkButton>
            <a className="btn btn-secondary" href={menuPath(business.slug)} target="_blank" rel="noopener">Preview</a>
          </nav>
          <section className="figures-section" aria-labelledby="menu-figures">
            <h2 id="menu-figures">Your menu</h2>
            <dl className="figures">
              <Figure label="Dishes" value={menu.data.items} to="/dashboard/menu" />
              <Figure label="Available" value={menu.data.available} to="/dashboard/menu?show=available" />
              <Figure label="Sold out" value={menu.data.soldOut} to="/dashboard/menu?show=sold_out" />
              <Figure label="No Tamil name" value={menu.data.noTamil} to="/dashboard/menu?show=no_tamil" />
            </dl>
          </section>
        </>
      )}
      <section className="figures-section" aria-labelledby="activity-figures">
        <h2 id="activity-figures">Customer activity <span className="muted">since you started</span></h2>
        {Boolean(activity.data?.menuOpens) && <DemoBanner sampleActivity />}
        {activity.data ? (
          <dl className="figures">
            <Figure label="Menu opens" value={activity.data.menuOpens} to="/dashboard/analytics" />
            <Figure label="WhatsApp order-request taps" value={activity.data.whatsappClicks} to="/dashboard/analytics" />
          </dl>
        ) : activity.error ? (
          <div className="card figures-error" role="alert"><p>{activity.error}</p><Button onClick={activity.reload}>Try again</Button></div>
        ) : <ListLoader rows={1} />}
        <p className="muted">A tap means a customer opened WhatsApp to send you a request. It is not a confirmed order.</p>
      </section>
    </>
  );
}
