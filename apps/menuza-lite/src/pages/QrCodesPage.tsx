import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useBusiness } from '../auth/BusinessProvider';
import { Button, LinkButton } from '../components/Button';
import { ConfirmDialog } from '../components/Dialog';
import { SelectField, TextField } from '../components/Field';
import { PageHeader } from '../components/PageHeader';
import { StickerPreview } from '../components/qr/StickerPreview';
import { EmptyState, ErrorState, ListLoader } from '../components/States';
import { useToast } from '../components/Toast';
import { publicOrigin } from '../config';
import { useLoad } from '../hooks/useLoad';
import { usePageTitle } from '../hooks/usePageTitle';
import { errorMessage } from '../services/api';
import { useApi } from '../services/ApiProvider';
import '../styles/qr.css';
import type { RestaurantTable } from '../types';
import { menuColours, THEME_COLOURS } from '../utils/colour';
import { menuUrl, normalizeTableCode } from '../utils/links';
import { downloadBlob, nextTableCodes, qrPngFile, qrSvgFile } from '../utils/qr';
import { sheetPlan, STICKER_SIZES, stickerPdf, stickerPng, type Sticker, type StickerDesign, type StickerLook, type StickerSize } from '../utils/sticker';

const MAX_AT_ONCE = 50;
const ALL = '*';
const DESIGNS: { value: StickerDesign; name: string }[] = [{ value: 'royal', name: 'Royal' }, { value: 'ivory', name: 'Ivory' }, { value: 'plain', name: 'Plain, saves ink' }];
const SIZES: { value: StickerSize; name: string; use: string }[] = [
  { value: 'small', name: 'Small', use: 'tables' }, { value: 'medium', name: 'Medium', use: 'counter' }, { value: 'large', name: 'Large', use: 'door or wall' },
];
const cm = (mm: number) => String(Number((mm / 10).toFixed(1)));
const byCode = (a: RestaurantTable, b: RestaurantTable) => a.code.localeCompare(b.code, 'en', { numeric: true });

const showStudio = () => document.getElementById('qr-studio-title')?.scrollIntoView({ block: 'center' });

export default function QrCodesPage() {
  usePageTitle('QR stickers');
  const api = useApi();
  const notify = useToast();
  const { business } = useBusiness();
  const tables = useLoad(useCallback(() => api.tables.list(business.id), [api, business.id]));
  const [selected, setSelected] = useState<string | null>(null);
  const [design, setDesign] = useState<StickerDesign>('royal');
  const [size, setSize] = useState<StickerSize>('small');
  const [making, setMaking] = useState<'sheet' | 'shop' | 'png' | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [removing, setRemoving] = useState<RestaurantTable | null>(null);
  const [count, setCount] = useState('5');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<{ count?: string; name?: string }>({});
  const [adding, setAdding] = useState<'count' | 'name' | null>(null);

  const origin = publicOrigin();
  const isLocal = /^https?:\/\/(localhost|127\.|\[::1\])/.test(origin);
  const list = [...(tables.data ?? [])].sort(byCode);
  // The table may have been removed since it was chosen.
  const all = selected === ALL && list.length > 0;
  const code = all ? list[0]?.code ?? null : list.some((table) => table.code === selected) ? selected : null;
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

  const logoUrl = api.images.url(business.logoPath);
  useEffect(() => {
    setLogo(null);
    if (!logoUrl) return;
    const image = new Image();
    // Without this the browser refuses to save a drawing that holds the logo.
    image.crossOrigin = 'anonymous';
    image.onload = () => setLogo(image);
    image.src = logoUrl;
    return () => { image.onload = null; };
  }, [logoUrl]);

  const { theme, deep } = menuColours(business.brandColor ?? THEME_COLOURS[business.theme]);
  const look: StickerLook = { design, theme, deep, logo };
  const stickerFor = (table: string | null): Sticker => ({ url: menuUrl(origin, business.slug, table), name: business.name, table });
  const stickers = all ? list.map((table) => stickerFor(table.code)) : [stickerFor(code)];
  const perSheet = STICKER_SIZES[size].across * STICKER_SIZES[size].down;
  const sheets = sheetPlan(stickers.length, size).length;

  const make = async (kind: 'sheet' | 'shop' | 'png') => {
    setMaking(kind);
    const which = all ? 'all-tables' : code ? code.toLowerCase() : 'restaurant';
    try {
      const file = kind === 'png' ? await stickerPng(stickerFor(code), look, size) : await stickerPdf(stickers, look, size, kind);
      downloadBlob(file, `${business.slug}-${which}-${size}${kind === 'shop' ? '-print-shop' : ''}.${kind === 'png' ? 'png' : 'pdf'}`);
    } catch {
      notify('The stickers could not be created. Try a smaller size.', 'error');
    } finally {
      setMaking(null);
    }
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
      <PageHeader title="QR stickers">Print these once. Menu and price changes appear without printing again.</PageHeader>

      {business.status === 'draft' && (
        <p className="notice">Your menu is not published yet, so customers who scan will see “not available”. <LinkButton variant="quiet" to="/dashboard/settings">Publish in Settings</LinkButton></p>
      )}
      {isLocal && <p className="notice">These codes point to {origin}, which only works on this computer. Open the dashboard from your public web address before printing.</p>}

      <section className="card qr-studio" aria-labelledby="qr-studio-title">
        <StickerPreview sticker={stickerFor(code)} look={look} />
        <div className="stack qr-controls">
          <h2 id="qr-studio-title">Your stickers</h2>
          <SelectField label="Sticker for" value={all ? ALL : code ?? ''} onChange={(event) => setSelected(event.target.value || null)}>
            <option value="">Whole restaurant</option>
            {list.length > 1 && <option value={ALL}>All {list.length} tables</option>}
            {list.map((table) => <option key={table.id} value={table.code}>Table {table.code}</option>)}
          </SelectField>
          <fieldset className="plain-fieldset">
            <legend className="field-label">Design</legend>
            <div className="choices">
              {DESIGNS.map((option) => (
                <label key={option.value} className="choice"><input type="radio" name="design" checked={design === option.value} onChange={() => setDesign(option.value)} /><span>{option.name}</span></label>
              ))}
            </div>
          </fieldset>
          <fieldset className="plain-fieldset">
            <legend className="field-label">Size</legend>
            <div className="choices sticker-sizes">
              {SIZES.map((option) => (
                <label key={option.value} className="choice">
                  <input type="radio" name="size" checked={size === option.value} onChange={() => setSize(option.value)} />
                  <span><strong>{option.name}</strong><span className="muted">{cm(STICKER_SIZES[option.value].width)} × {cm(STICKER_SIZES[option.value].height)} cm, {option.use}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sticker-files">
            <Button variant="primary" busy={making === 'sheet'} disabled={making !== null} onClick={() => void make('sheet')}>Download A4 sheet (PDF)</Button>
            <Button busy={making === 'shop'} disabled={making !== null} onClick={() => void make('shop')}>For a print shop (PDF)</Button>
            {!all && <Button busy={making === 'png'} disabled={making !== null} onClick={() => void make('png')}>Picture (PNG)</Button>}
          </div>
          <p className="muted">
            {all ? `${list.length} stickers, one for each table, on ${sheets} A4 ${sheets === 1 ? 'page' : 'pages'}.` : perSheet === 1 ? 'One sticker on the A4 page.' : `${perSheet} of the same sticker on one A4 page.`}
            {' '}Use sticker paper, print at 100% size, and cut along the dashed lines. The print shop file has one sticker on each page, with 3 mm extra for cutting.
          </p>
          <details className="only-code">
            <summary>Only the code, without the design</summary>
            <p className="qr-url"><a href={url} target="_blank" rel="noopener">{url}</a></p>
            <div className="row">
              <Button onClick={() => void download('png')}>Download PNG</Button>
              <Button onClick={() => void download('svg')}>Download SVG</Button>
            </div>
          </details>
        </div>
      </section>

      <section className="card stack" aria-labelledby="tables-title">
        <div className="page-header">
          <div><h2 id="tables-title">Table codes</h2><p className="muted">Optional. Each table gets its own code, so you know where an order comes from.</p></div>
          {list.length > 1 && <Button onClick={() => { setSelected(ALL); showStudio(); }}>Stickers for all tables</Button>}
        </div>
        {tables.error ? <ErrorState message={tables.error} onRetry={tables.reload} />
          : tables.loading ? <ListLoader rows={2} />
            : list.length === 0 ? <EmptyState title="No table codes yet">Say how many tables you have and Menuza will number them.</EmptyState>
              : (
                <ul className="table-list">
                  {list.map((table) => (
                    <li key={table.id} className={!all && table.code === code ? 'is-selected' : ''}>
                      <button type="button" className="table-open" aria-pressed={!all && table.code === code} onClick={() => { setSelected(table.code); showStudio(); }}>{table.code}</button>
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
