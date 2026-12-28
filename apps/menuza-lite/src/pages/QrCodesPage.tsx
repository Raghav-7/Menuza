import { useCallback, useState, type FormEvent } from 'react';
import { useBusiness } from '../auth/BusinessProvider';
import { Button, LinkButton } from '../components/Button';
import { ConfirmDialog } from '../components/Dialog';
import { TextField } from '../components/Field';
import { PageHeader } from '../components/PageHeader';
import { QrCard } from '../components/qr/QrCard';
import { EmptyState, ErrorState, ListLoader } from '../components/States';
import { useToast } from '../components/Toast';
import { publicOrigin } from '../config';
import { useLoad } from '../hooks/useLoad';
import { usePageTitle } from '../hooks/usePageTitle';
import { errorMessage } from '../services/api';
import { useApi } from '../services/ApiProvider';
import '../styles/qr.css';
import type { RestaurantTable } from '../types';
import { menuUrl, normalizeTableCode } from '../utils/links';
import { downloadBlob, nextTableCodes, qrPngFile, qrSvgFile } from '../utils/qr';

const MAX_AT_ONCE = 50;
const byCode = (a: RestaurantTable, b: RestaurantTable) => a.code.localeCompare(b.code, 'en', { numeric: true });

export default function QrCodesPage() {
  usePageTitle('QR codes');
  const api = useApi();
  const notify = useToast();
  const { business } = useBusiness();
  const tables = useLoad(useCallback(() => api.tables.list(business.id), [api, business.id]));
  const [selected, setSelected] = useState<string | null>(null);
  const [removing, setRemoving] = useState<RestaurantTable | null>(null);
  const [count, setCount] = useState('5');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<{ count?: string; name?: string }>({});
  const [adding, setAdding] = useState<'count' | 'name' | null>(null);

  const origin = publicOrigin();
  const isLocal = /^https?:\/\/(localhost|127\.|\[::1\])/.test(origin);
  const list = [...(tables.data ?? [])].sort(byCode);
  // The table may have been removed since it was chosen.
  const code = list.some((table) => table.code === selected) ? selected : null;
  const url = menuUrl(origin, business.slug, code);
  const subtitle = code ? `Table ${code}` : 'Scan to see our menu';

  const download = async (type: 'png' | 'svg') => {
    const fileName = `${business.slug}${code ? `-${code.toLowerCase()}` : ''}-qr.${type}`;
    try {
      await document.fonts?.ready;
      const label = { title: business.name, subtitle };
      downloadBlob(type === 'png' ? await qrPngFile(url, label) : new Blob([qrSvgFile(url, label)], { type: 'image/svg+xml' }), fileName);
    } catch {
      notify('The file could not be created. Try the other format.', 'error');
    }
  };

  const print = (what: 'one' | 'sheet') => {
    // The style sheet shows only the chosen layout on paper.
    document.body.dataset.print = what;
    // Some phones return from print() before the page has been drawn for paper.
    window.addEventListener('afterprint', () => { delete document.body.dataset.print; }, { once: true });
    window.print();
  };

  const add = async (codes: string[], from: 'count' | 'name') => {
    setAdding(from);
    try {
      const added = await api.tables.create(business.id, codes);
      tables.setData((old) => [...(old ?? []), ...added]);
      setName('');
      notify(added.length === 1 ? `Table ${codes[0]} added` : `${added.length} tables added`);
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setAdding(null);
    }
  };

  const addMany = (event: FormEvent) => {
    event.preventDefault();
    const number = Number(count);
    if (!Number.isInteger(number) || number < 1 || number > MAX_AT_ONCE) return setErrors({ count: `Enter a number from 1 to ${MAX_AT_ONCE}.` });
    setErrors({});
    void add(nextTableCodes(list.map((table) => table.code), number), 'count');
  };
  const addNamed = (event: FormEvent) => {
    event.preventDefault();
    const wanted = normalizeTableCode(name);
    if (!wanted) return setErrors({ name: 'Use up to 12 letters, numbers or hyphens, like T12 or PATIO-1.' });
    if (list.some((table) => table.code === wanted)) return setErrors({ name: `Table ${wanted} already exists.` });
    setErrors({});
    void add([wanted], 'name');
  };

  return (
    <>
      <PageHeader title="QR codes">Print these once. Menu and price changes appear without printing again.</PageHeader>

      {business.status === 'draft' && (
        <p className="notice">Your menu is not published yet, so customers who scan will see “not available”. <LinkButton variant="quiet" to="/dashboard/settings">Publish in Settings</LinkButton></p>
      )}
      {isLocal && <p className="notice">These codes point to {origin}, which only works on this computer. Open the dashboard from your public web address before printing.</p>}

      <section className="card qr-studio" aria-labelledby="qr-studio-title">
        <div className="qr-preview print-one"><QrCard url={url} title={business.name} subtitle={subtitle} /></div>
        <div className="stack qr-controls">
          <h2 id="qr-studio-title">{code ? `Table ${code}` : 'Restaurant code'}</h2>
          <p className="muted">
            {code ? 'Orders sent from this code include the table number.' : 'One code for your whole restaurant: the door, the counter, your bills.'}
          </p>
          <p className="qr-url"><a href={url} target="_blank" rel="noopener">{url}</a></p>
          <div className="row">
            <Button variant="primary" onClick={() => void download('png')}>Download PNG</Button>
            <Button onClick={() => void download('svg')}>Download SVG</Button>
            <Button onClick={() => print('one')}>Print</Button>
          </div>
          <p className="muted">PNG suits WhatsApp and home printing. SVG stays sharp at any size for a print shop.</p>
          {code && <div><Button variant="quiet" onClick={() => setSelected(null)}>Back to the restaurant code</Button></div>}
        </div>
      </section>

      <section className="card stack" aria-labelledby="tables-title">
        <div className="page-header">
          <div><h2 id="tables-title">Table codes</h2><p className="muted">Optional. Each table gets its own code, so you know where an order comes from.</p></div>
          {list.length > 0 && <Button variant="primary" onClick={() => print('sheet')}>Print all on A4</Button>}
        </div>
        {tables.error ? <ErrorState message={tables.error} onRetry={tables.reload} />
          : tables.loading ? <ListLoader rows={2} />
            : list.length === 0 ? <EmptyState title="No table codes yet">Say how many tables you have and Menuza will number them.</EmptyState>
              : (
                <ul className="table-list">
                  {list.map((table) => (
                    <li key={table.id} className={table.code === code ? 'is-selected' : ''}>
                      <button type="button" className="table-open" aria-pressed={table.code === code} onClick={() => { setSelected(table.code); document.getElementById('qr-studio-title')?.scrollIntoView({ block: 'center' }); }}>{table.code}</button>
                      <button type="button" className="icon-btn" aria-label={`Remove table ${table.code}`} onClick={() => setRemoving(table)}>✕</button>
                    </li>
                  ))}
                </ul>
              )}
        {!tables.loading && !tables.error && (
          <div className="form-grid">
            <form className="inline-form" onSubmit={addMany} noValidate>
              <TextField label="Tables to add" type="number" inputMode="numeric" min={1} max={MAX_AT_ONCE} value={count} error={errors.count} onChange={(event) => setCount(event.target.value)} />
              <Button type="submit" busy={adding === 'count'}>Add tables</Button>
            </form>
            <form className="inline-form" onSubmit={addNamed} noValidate>
              <TextField label="Or add one by name" placeholder="PATIO-1" maxLength={12} autoCapitalize="characters" value={name} error={errors.name} onChange={(event) => setName(event.target.value)} />
              <Button type="submit" busy={adding === 'name'}>Add</Button>
            </form>
          </div>
        )}
      </section>

      <div className="print-sheet" aria-hidden="true">
        {list.map((table) => <QrCard key={table.id} url={menuUrl(origin, business.slug, table.code)} title={business.name} subtitle={`Table ${table.code}`} />)}
      </div>

      {removing && (
        <ConfirmDialog
          title={`Remove table ${removing.code}?`} confirmLabel="Remove table" onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.tables.remove(removing.id);
            tables.setData((old) => old?.filter((table) => table.id !== removing.id));
            notify(`Table ${removing.code} removed`);
          }}
        >
          <p>A code already printed for this table still opens your menu and still puts {removing.code} in the order message. Its visits are no longer counted by table.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
