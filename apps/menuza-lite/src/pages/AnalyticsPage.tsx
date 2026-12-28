import { useCallback, useState } from 'react';
import { useBusiness } from '../auth/BusinessProvider';
import { BarList } from '../components/analytics/BarList';
import { OpensChart } from '../components/analytics/OpensChart';
import { LinkButton } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, ListLoader } from '../components/States';
import { useLoad } from '../hooks/useLoad';
import { usePageTitle } from '../hooks/usePageTitle';
import { useApi } from '../services/ApiProvider';
import '../styles/analytics.css';
import type { AnalyticsSummary, Language } from '../types';

const RANGES = [{ days: 1, label: 'Today' }, { days: 7, label: 'Last 7 days' }, { days: 30, label: 'Last 30 days' }] as const;

export default function AnalyticsPage() {
  usePageTitle('Analytics');
  const api = useApi();
  const { business } = useBusiness();
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const summary = useLoad(useCallback(() => api.analytics.summary(business.id, days), [api, business.id, days]));

  return (
    <>
      <PageHeader title="Analytics">What customers looked at on your digital menu. Your own visits while signed in are not counted.</PageHeader>
      <div className="range-picker" role="group" aria-label="Dates">
        {RANGES.map((range) => (
          <button key={range.days} type="button" aria-pressed={days === range.days} onClick={() => setDays(range.days)}>{range.label}</button>
        ))}
      </div>
      <DemoBanner sampleActivity />
      {summary.error ? <ErrorState message={summary.error} onRetry={summary.reload} />
        : summary.loading || !summary.data ? <ListLoader />
          : <Figures data={summary.data} days={days} />}
    </>
  );
}

function Figures({ data, days }: { data: AnalyticsSummary; days: 1 | 7 | 30 }) {
  if (data.menuOpens + data.itemViews + data.whatsappClicks === 0) {
    return (
      <div className="card">
        <EmptyState title="No activity in this period" action={<LinkButton to="/dashboard/qr">Get your QR code</LinkButton>}>
          Figures appear here after customers open your menu.
        </EmptyState>
      </div>
    );
  }
  return (
    <>
      <dl className="period-figures card">
        <div><dt>Menu opens</dt><dd>{data.menuOpens}</dd></div>
        <div><dt>Dish details opened</dt><dd>{data.itemViews}</dd></div>
        <div><dt>WhatsApp order taps</dt><dd>{data.whatsappClicks}</dd></div>
      </dl>
      <p className="muted">A menu open can come from a QR scan, a shared link or a page refresh. A WhatsApp tap means the customer opened WhatsApp with an order written. Only your chat shows whether they sent it.</p>
      <section className="card" aria-labelledby="opens-title">
        <h2 id="opens-title">Menu opens by {days === 1 ? 'hour' : 'day'}</h2>
        <OpensChart series={data.series} hourly={days === 1} />
      </section>
      <div className="analytics-pair">
        <section className="card" aria-labelledby="dishes-title">
          <h2 id="dishes-title">Most viewed dishes</h2>
          {data.topItems.length ? <BarList unit="views" rows={data.topItems.map((item) => ({ key: item.itemId, label: item.nameEn, value: item.views }))} />
            : <p className="muted">No dish details were opened in this period.</p>}
        </section>
        <section className="card" aria-labelledby="language-title">
          <h2 id="language-title">Language</h2>
          <LanguageSplit title="Menu opened in" counts={data.openedIn} />
          <LanguageSplit title="Customers switched to" counts={data.switchedTo} />
        </section>
      </div>
      <section className="card" aria-labelledby="table-title">
        <h2 id="table-title">By table</h2>
        {data.tables.length ? (
          <table className="data-table">
            <thead><tr><th scope="col">Table</th><th scope="col">Menu opens</th><th scope="col">WhatsApp taps</th></tr></thead>
            <tbody>{data.tables.map((table) => <tr key={table.code}><th scope="row">{table.code}</th><td>{table.opens}</td><td>{table.whatsappClicks}</td></tr>)}</tbody>
          </table>
        ) : <p className="muted">No visits from table QR codes in this period.</p>}
      </section>
    </>
  );
}

function LanguageSplit({ title, counts }: { title: string; counts: Record<Language, number> }) {
  return (
    <div className="language-split">
      <h3>{title}</h3>
      {counts.en + counts.ta === 0 ? <p className="muted">None in this period.</p>
        : <BarList unit="times" rows={[{ key: 'en', label: 'English', value: counts.en }, { key: 'ta', label: 'தமிழ்', value: counts.ta }]} />}
    </div>
  );
}
