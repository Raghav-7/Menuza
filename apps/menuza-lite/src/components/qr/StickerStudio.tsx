import { useEffect, useState } from 'react';
import { publicOrigin } from '../../config';
import { useApi } from '../../services/ApiProvider';
import '../../styles/qr.css';
import type { Business } from '../../types';
import { menuColours, THEME_COLOURS } from '../../utils/colour';
import { menuUrl } from '../../utils/links';
import { downloadBlob, qrPngFile, qrSvgFile } from '../../utils/qr';
import { sheetPlan, STICKER_FORMATS, stickerPdf, stickerPng, type Sticker, type StickerDesign, type StickerFormat, type StickerLook, type StickerShape } from '../../utils/sticker';
import { Button } from '../Button';
import { SelectField } from '../Field';
import { useToast } from '../Toast';
import { StickerPreview } from './StickerPreview';

/** Chosen in place of one table. */
export const ALL_TABLES = '*';

const DESIGNS: { value: StickerDesign; name: string }[] = [{ value: 'royal', name: 'Royal' }, { value: 'ivory', name: 'Ivory' }, { value: 'plain', name: 'Plain, saves ink' }];
const SHAPES: { value: StickerShape; name: string; first: StickerFormat }[] = [
  { value: 'card', name: 'Upright', first: 'small' }, { value: 'round', name: 'Round', first: 'round-small' }, { value: 'tent', name: 'Table tent', first: 'tent' },
];
const SIZES: { value: StickerFormat; name: string; detail: string }[] = [
  { value: 'small', name: 'Small', detail: '6 × 8.5 cm, tables' }, { value: 'medium', name: 'Medium', detail: '9 × 12.8 cm, counter' }, { value: 'large', name: 'Large', detail: '18 × 25.5 cm, door or wall' },
  { value: 'round-small', name: 'Small', detail: '6 cm across, tables' }, { value: 'round-medium', name: 'Medium', detail: '9 cm across, counter' }, { value: 'round-large', name: 'Large', detail: '18 cm across, door or window' },
];

interface Props {
  shop: Pick<Business, 'name' | 'slug' | 'logoPath' | 'theme' | 'brandColor'>;
  /** Table names, in the order to print them. */
  tables: string[];
  selected: string | null;
  onSelect: (selected: string | null) => void;
}

/** Chooses, shows and downloads the stickers of one restaurant. */
export function StickerStudio({ shop, tables, selected, onSelect }: Props) {
  const api = useApi();
  const notify = useToast();
  const [design, setDesign] = useState<StickerDesign>('royal');
  const [format, setFormat] = useState<StickerFormat>('small');
  const [making, setMaking] = useState<'sheet' | 'shop' | 'png' | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);

  const all = selected === ALL_TABLES && tables.length > 0;
  // The table may have been removed since it was chosen.
  const code = all ? tables[0] ?? null : tables.find((table) => table === selected) ?? null;
  const url = menuUrl(publicOrigin(), shop.slug, code);

  const logoUrl = api.images.url(shop.logoPath);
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

  const { theme, deep } = menuColours(shop.brandColor ?? THEME_COLOURS[shop.theme]);
  const look: StickerLook = { design, theme, deep, logo };
  const stickerFor = (table: string | null): Sticker => ({ url: menuUrl(publicOrigin(), shop.slug, table), name: shop.name, table });
  const stickers = all ? tables.map(stickerFor) : [stickerFor(code)];
  const { shape, across, down } = STICKER_FORMATS[format];
  const sizes = SIZES.filter((size) => STICKER_FORMATS[size.value].shape === shape);
  const tent = shape === 'tent';
  const noun = tent ? 'table tent' : 'sticker';
  const sheets = sheetPlan(stickers.length, format).length;

  const make = async (kind: 'sheet' | 'shop' | 'png') => {
    setMaking(kind);
    const which = all ? 'all-tables' : code ? code.toLowerCase() : 'restaurant';
    try {
      const file = kind === 'png' ? await stickerPng(stickerFor(code), look, format) : await stickerPdf(stickers, look, format, kind);
      downloadBlob(file, `${shop.slug}-${which}-${format}${kind === 'shop' ? '-print-shop' : ''}.${kind === 'png' ? 'png' : 'pdf'}`);
    } catch {
      notify('The stickers could not be created. Try a smaller size.', 'error');
    } finally {
      setMaking(null);
    }
  };

  const downloadCode = async (type: 'png' | 'svg') => {
    try {
      await document.fonts?.ready;
      const label = { title: shop.name, subtitle: code ? `Table ${code}` : 'Scan to see our menu' };
      downloadBlob(type === 'png' ? await qrPngFile(url, label) : new Blob([qrSvgFile(url, label)], { type: 'image/svg+xml' }), `${shop.slug}${code ? `-${code.toLowerCase()}` : ''}-qr.${type}`);
    } catch {
      notify('The file could not be created. Try the other format.', 'error');
    }
  };

  return (
    <section className="card qr-studio" aria-labelledby="qr-studio-title">
      <StickerPreview sticker={stickerFor(code)} look={look} shape={shape} />
      <div className="stack qr-controls">
        <h2 id="qr-studio-title">Choose and download</h2>
        <SelectField label="Sticker for" value={all ? ALL_TABLES : code ?? ''} onChange={(event) => onSelect(event.target.value || null)}>
          <option value="">Whole restaurant</option>
          {tables.length > 1 && <option value={ALL_TABLES}>All {tables.length} tables</option>}
          {tables.map((table) => <option key={table} value={table}>Table {table}</option>)}
        </SelectField>
        <fieldset className="plain-fieldset">
          <legend className="field-label">Shape</legend>
          <div className="choices">
            {SHAPES.map((option) => (
              <label key={option.value} className="choice"><input type="radio" name="shape" checked={shape === option.value} onChange={() => setFormat(option.first)} /><span>{option.name}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset className="plain-fieldset">
          <legend className="field-label">Design</legend>
          <div className="choices">
            {DESIGNS.map((option) => (
              <label key={option.value} className="choice"><input type="radio" name="design" checked={design === option.value} onChange={() => setDesign(option.value)} /><span>{option.name}</span></label>
            ))}
          </div>
        </fieldset>
        {sizes.length > 0 && (
          <fieldset className="plain-fieldset">
            <legend className="field-label">Size</legend>
            <div className="choices sticker-sizes">
              {sizes.map((option) => (
                <label key={option.value} className="choice">
                  <input type="radio" name="size" checked={format === option.value} onChange={() => setFormat(option.value)} />
                  <span><strong>{option.name}</strong><span className="muted">{option.detail}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="sticker-files">
          <Button variant="primary" busy={making === 'sheet'} disabled={making !== null} onClick={() => void make('sheet')}>Download A4 sheet (PDF)</Button>
          <Button busy={making === 'shop'} disabled={making !== null} onClick={() => void make('shop')}>For a print shop (PDF)</Button>
          {!all && <Button busy={making === 'png'} disabled={making !== null} onClick={() => void make('png')}>Picture (PNG)</Button>}
        </div>
        <p className="muted">
          {all ? `${tables.length} ${noun}s, one for each table, on ${sheets} A4 ${sheets === 1 ? 'page' : 'pages'}.` : across * down === 1 ? 'One sticker on the A4 page.' : `${across * down} of the same ${noun} on one A4 page.`}
          {tent
            ? ' It stands 11 cm high and shows the code on both sides. Use thick paper and print at 100% size. Cut along the dashed lines, fold along the three thin lines, and glue one white end over the other.'
            : ' Use sticker paper, print at 100% size, and cut along the dashed lines.'}
          {` The print shop file has one ${noun} on each page, with 3 mm extra for cutting.`}
        </p>
        <details className="only-code">
          <summary>Only the code, without the design</summary>
          <p className="qr-url"><a href={url} target="_blank" rel="noopener">{url}</a></p>
          <div className="row">
            <Button onClick={() => void downloadCode('png')}>Download PNG</Button>
            <Button onClick={() => void downloadCode('svg')}>Download SVG</Button>
          </div>
        </details>
      </div>
    </section>
  );
}

/** Warns before anyone prints a code that customers cannot use. */
export function LocalAddressNotice() {
  const origin = publicOrigin();
  if (!/^https?:\/\/(localhost|127\.|\[::1\])/.test(origin)) return null;
  return <p className="notice">These codes point to {origin}, which only works on this computer. Open Menuza from its public web address before printing.</p>;
}
