import { useCallback, useState, type FormEvent } from 'react';
import { useBusiness } from '../auth/BusinessProvider';
import { Button, ExternalButton, LinkButton } from '../components/Button';
import { ConfirmDialog } from '../components/Dialog';
import { TextField } from '../components/Field';
import { FoodMark } from '../components/FoodMark';
import { LeaveGuard } from '../components/owner/LeaveGuard';
import { MenuTabs } from '../components/owner/MenuTabs';
import { PageHero } from '../components/PageHero';
import { EmptyState, ErrorState, ListLoader } from '../components/States';
import { useToast } from '../components/Toast';
import { publicOrigin } from '../config';
import { useLoad } from '../hooks/useLoad';
import { usePageTitle } from '../hooks/usePageTitle';
import { errorMessage } from '../services/api';
import { useApi } from '../services/ApiProvider';
import '../styles/owner-pages.css';
import type { Business, CateringMode, Category, MenuItem } from '../types';
import { MEMBERS_MAX, NOTICE_MAX } from '../utils/catering';
import { cateringPath, menuPath } from '../utils/links';
import { formatInr } from '../utils/money';
import { parsePrice } from '../validation';

const MODES: { mode: CateringMode; label: string; detail: string; icon: string }[] = [
  { mode: 'off', label: 'No catering', detail: 'Your menu stays exactly as it is.', icon: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M6.5 6.5l11 11' },
  { mode: 'also', label: 'Catering beside our normal menu', detail: 'Your menu gets a Catering button. You choose the dishes and give each a price per person.', icon: 'M5 4v7a3 3 0 0 0 6 0V4M8 4v16M17 20v-7c-3-1-3-8 0-9v16' },
  { mode: 'only', label: 'We only do catering', detail: 'Your link and QR code open the catering menu. The prices on your Menu page are then per person.', icon: 'M3 13C6 6 14 4 21 6c0 8-6 13-13 12-3 0-5-2-5-5ZM3 13c6 0 12-2 18-7' },
];

export default function CateringPage() {
  usePageTitle('Catering');
  const api = useApi();
  const { business } = useBusiness();
  const { data, error, reload, setData } = useLoad(useCallback(async () => {
    const [categories, items] = await Promise.all([api.menu.listCategories(business.id), api.menu.listItems(business.id)]);
    return { categories, items };
  }, [api, business.id]));
  const { catering } = business;
  const visible = data?.categories.filter((category) => category.enabled) ?? [];
  const offered = data?.items.filter((item) => visible.some(({ id }) => id === item.categoryId) && (catering === 'only' ? item.available : item.guestPrice !== null)).length ?? 0;

  const pictures = [...new Set((data?.items ?? []).flatMap((item) => api.images.url(item.imagePath) ?? []))].slice(0, 3);

  return (
    <>
      <MenuTabs />
      <PageHero title="Catering" pictures={pictures}>
        For weddings and other functions. Customers enter the number of members, choose dishes from your menu onto a banana leaf, and get an approximate quotation to send you on WhatsApp.
      </PageHero>
      <div className="stack catering-page">
        <ModeCard />
        {catering !== 'off' && (
          <>
            <LimitsCard key={`${business.cateringMinGuests} ${business.cateringNoticeDays}`} />
            {!data && (error ? <ErrorState message={error} onRetry={reload} /> : <ListLoader />)}
            {data && <ShareCard business={business} offered={offered} />}
            {data && !data.items.length && (
              <EmptyState title="Add your dishes first" action={<><LinkButton variant="primary" to="/dashboard/menu?add=1">Add a dish</LinkButton> <LinkButton to="/dashboard/scan">Scan a menu card</LinkButton></>}>
                Customers choose from the dishes on your menu.
              </EmptyState>
            )}
            {data && data.items.length > 0 && catering === 'only' && (
              <section className="card">
                <h2>Your dishes</h2>
                <p>Customers can choose from {offered === 1 ? '1 dish' : `${offered} dishes`}: everything on your Menu page that is switched on. The price there is for one person.</p>
                <p><LinkButton to="/dashboard/menu">Go to your dishes</LinkButton></p>
              </section>
            )}
            {data && data.items.length > 0 && catering === 'also' && (
              <PricesCard
                categories={data.categories} items={data.items}
                onSaved={(saved) => setData((old) => old && { ...old, items: old.items.map((item) => (item.id === saved.id ? saved : item)) })}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}

function ModeCard() {
  const api = useApi();
  const notify = useToast();
  const { business, setBusiness } = useBusiness();
  const [asking, setAsking] = useState<CateringMode | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (catering: CateringMode) => {
    setBusiness(await api.business.update(business.id, { catering }));
    notify(catering === 'off' ? 'Catering is switched off.' : catering === 'also' ? 'Catering is switched on, beside your menu.' : 'Your link now opens the catering menu.');
  };
  const pick = async (next: CateringMode) => {
    if (busy || next === business.catering) return;
    // Both ways change what every price on the Menu page means.
    if (next === 'only' || business.catering === 'only') return setAsking(next);
    setBusy(true);
    try {
      await save(next);
    } catch (cause) {
      notify(errorMessage(cause), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <fieldset className="plain-fieldset">
        <legend><h2>Do you cater for functions?</h2></legend>
        <div className="catering-modes">
          {MODES.map(({ mode, label, detail, icon }) => (
            <label key={mode} className="catering-mode">
              <input type="radio" name="catering" aria-label={label} aria-describedby={`mode-${mode}`} checked={business.catering === mode} onChange={() => void pick(mode)} />
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
              <span><strong>{label}</strong><span id={`mode-${mode}`} className="muted">{detail}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {asking && (
        <ConfirmDialog
          title={asking === 'only' ? 'Show only the catering menu?' : 'Stop using only the catering menu?'} confirmLabel={asking === 'only' ? 'Only catering' : 'Change'}
          onConfirm={() => save(asking)} onClose={() => setAsking(null)}
        >
          {asking === 'only'
            ? <p>Customers will no longer see your normal menu, and cannot order single plates. The prices on your Menu page will be shown as prices per person, so check them first.</p>
            : <p>Your link will open a normal menu, and the prices on your Menu page will be shown as prices for one plate. Check them before customers do.</p>}
        </ConfirmDialog>
      )}
    </section>
  );
}

const whole = (text: string, min: number, max: number): number | null => {
  const clean = text.trim();
  const value = Number(clean);
  return /^\d{1,5}$/.test(clean) && value >= min && value <= max ? value : null;
};

function LimitsCard() {
  const api = useApi();
  const notify = useToast();
  const { business, setBusiness } = useBusiness();
  const [least, setLeast] = useState(String(business.cateringMinGuests));
  const [notice, setNotice] = useState(String(business.cateringNoticeDays));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const cateringMinGuests = whole(least, 1, MEMBERS_MAX);
  const cateringNoticeDays = whole(notice, 0, NOTICE_MAX);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (busy || cateringMinGuests === null || cateringNoticeDays === null) return;
    setBusy(true);
    try {
      setBusiness(await api.business.update(business.id, { cateringMinGuests, cateringNoticeDays }));
      notify('Saved.');
    } catch (cause) {
      notify(errorMessage(cause), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h2>What you accept</h2>
      <form className="stack" noValidate onSubmit={(event) => void submit(event)}>
        <div className="form-grid">
          <TextField
            label="Smallest number of members" inputMode="numeric" autoComplete="off" value={least} hint="Customers cannot ask for fewer."
            error={tried && cateringMinGuests === null ? `Enter a number from 1 to ${MEMBERS_MAX.toLocaleString('en-IN')}.` : null} onChange={(event) => setLeast(event.target.value)}
          />
          <TextField
            label="Days of notice" inputMode="numeric" autoComplete="off" value={notice} hint="How many days before the function they must ask."
            error={tried && cateringNoticeDays === null ? `Enter a number from 0 to ${NOTICE_MAX}.` : null} onChange={(event) => setNotice(event.target.value)}
          />
        </div>
        <div><Button type="submit" busy={busy}>Save</Button></div>
      </form>
    </section>
  );
}

function ShareCard({ business, offered }: { business: Business; offered: number }) {
  const notify = useToast();
  // A caterer's own link is the catering menu.
  const path = business.catering === 'only' ? menuPath(business.slug) : cateringPath(business.slug);
  const url = publicOrigin() + path;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify('Link copied.');
    } catch {
      notify('The link could not be copied. Press and hold it instead.', 'error');
    }
  };
  return (
    <section className="card">
      <h2>Your catering link</h2>
      <p className="address-change">{url}</p>
      {!offered && <p className="combo-warning">{business.catering === 'only' ? 'You have no dishes to show yet, so customers see an empty page.' : 'No dish has a price per person yet, so customers do not see the Catering button.'}</p>}
      {(business.status !== 'published' || business.suspended) && <p className="combo-warning">Customers cannot open it until your menu is published.</p>}
      <div className="row"><Button onClick={() => void copy()}>Copy link</Button><ExternalButton href={path}>See it as a customer</ExternalButton></div>
    </section>
  );
}

function PricesCard({ categories, items, onSaved }: { categories: Category[]; items: MenuItem[]; onSaved: (item: MenuItem) => void }) {
  const api = useApi();
  const notify = useToast();
  /** Only what was typed since the last save. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = (item: MenuItem) => (item.guestPrice === null ? '' : String(item.guestPrice));
  const read = (text: string) => (text.trim() ? parsePrice(text) : null);
  const wrong = (item: MenuItem) => Boolean(typed[item.id]?.trim()) && read(typed[item.id] ?? '') === null;
  const changed = items.filter((item) => typed[item.id] !== undefined && (wrong(item) || read(typed[item.id] ?? '') !== item.guestPrice));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setTried(true);
    const form = event.currentTarget;
    if (items.some(wrong)) {
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid]')?.focus());
      return;
    }
    setBusy(true);
    try {
      for (const item of changed) {
        onSaved(await api.menu.updateItem(item.id, { guestPrice: read(typed[item.id] ?? '') }));
        setTyped(({ [item.id]: _done, ...rest }) => rest);
      }
      setTried(false);
      notify('Catering prices saved.');
    } catch (cause) {
      notify(`${errorMessage(cause)} What was saved so far is kept.`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <LeaveGuard when={changed.length > 0} />
      <h2>Dishes and prices per person</h2>
      <p className="muted">Type what one person pays for this dish at a function. Leave it empty if you do not offer the dish. Your normal menu prices do not change.</p>
      <form noValidate onSubmit={(event) => void submit(event)}>
        {categories.map((category) => {
          const dishes = items.filter((item) => item.categoryId === category.id);
          if (!dishes.length) return null;
          return (
            <fieldset key={category.id} className="plain-fieldset catering-group" disabled={busy}>
              <legend>{category.nameEn}{!category.enabled && <span className="badge badge-off">Hidden from menu</span>}</legend>
              {!category.enabled && <p className="combo-warning">Customers cannot choose these while the category is hidden.</p>}
              <ul className="catering-prices">
                {dishes.map((item) => {
                  const bad = tried && wrong(item);
                  return (
                    <li key={item.id}>
                      <FoodMark type={item.foodType} />
                      <span className="catering-dish">{item.nameEn}<span className="muted">Menu price {formatInr(item.price)}</span></span>
                      <span className={`input-prefixed ${bad ? 'price-invalid' : ''}`}>
                        <span aria-hidden="true">₹</span>
                        <input
                          inputMode="decimal" autoComplete="off" placeholder="–" aria-label={`${item.nameEn}: price per person in rupees`} aria-invalid={bad || undefined}
                          aria-describedby={bad ? 'catering-price-error' : undefined} value={typed[item.id] ?? saved(item)}
                          onChange={(event) => { const { value } = event.target; setTyped((old) => ({ ...old, [item.id]: value })); }}
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
        {tried && items.some(wrong) && <p className="form-error" id="catering-price-error" role="alert">Enter prices like 120 or 120.50.</p>}
        <div className={`catering-save ${changed.length ? 'catering-unsaved' : ''}`}>
          <Button type="submit" variant="primary" busy={busy} disabled={!changed.length && !busy}>Save prices</Button>
          <span className="muted" role="status">{changed.length ? `${changed.length} not saved yet` : ''}</span>
        </div>
      </form>
    </section>
  );
}
