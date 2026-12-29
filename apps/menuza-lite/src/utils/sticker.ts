import { makePdf, type PdfImage, type PdfItem, type PdfPage } from './pdf';
import { qrRuns } from './qr';

export type StickerDesign = 'royal' | 'ivory' | 'plain';
export type StickerSize = 'small' | 'medium' | 'large';
export interface Sticker { url: string; name: string; table: string | null }
export interface StickerLook { design: StickerDesign; /** The menu's two main colours. */ theme: string; deep: string; logo: CanvasImageSource & { width: number; height: number } | null }

/** Width and height in millimetres. All have the same shape, so one drawing fits them. */
export const STICKER_SIZES: Record<StickerSize, { width: number; height: number; across: number; down: number; dpi: number }> = {
  small: { width: 60, height: 85, across: 3, down: 3, dpi: 300 },
  medium: { width: 90, height: 127.5, across: 2, down: 2, dpi: 300 },
  large: { width: 180, height: 255, across: 1, down: 1, dpi: 200 },
};
const A4 = { width: 210, height: 297 };
/** Space between stickers on a sheet. */
const GAP = 3;
/** Print shops cut through colour that runs this far past the edge. */
const BLEED = 3;

// The drawing is made on a grid of 600 x 850 units.
const WIDTH = 600;
const HEIGHT = 850;
const INK = '#24060d';
const GOLD = '#c9a35c';
const SERIF = "'Marcellus', 'Noto Serif Tamil Variable', 'Anek Tamil Variable', serif";
const SANS = "'Anek Tamil Variable', 'Nirmala UI', sans-serif";
const SCAN_EN = 'Scan to see our menu';
const SCAN_TA = 'மெனுவைப் பார்க்க ஸ்கேன் செய்யுங்கள்';

const panel = (table: string | null) => (table ? { x: 125, y: 246, size: 350 } : { x: 90, y: 252, size: 420 });

/** Where the code sits: the modules start inside the blank border that scanners need. */
function codeArea(sticker: Sticker) {
  const { x, y, size } = panel(sticker.table);
  const { runs, count } = qrRuns(sticker.url, 'Q');
  return { runs, x, y, module: size / count };
}

/** Canvas only uses a font that has already been fetched. */
export async function loadStickerFonts(name: string): Promise<void> {
  await Promise.all([
    document.fonts?.load("40px 'Marcellus'", name),
    document.fonts?.load("600 40px 'Noto Serif Tamil Variable'", name + SCAN_TA),
    document.fonts?.load("600 40px 'Anek Tamil Variable'", name + SCAN_TA + SCAN_EN),
  ]);
}

/** The most even split into two lines. */
function twoLines(name: string): string[] {
  const words = name.split(/\s+/);
  let best = [name];
  let shortest = Infinity;
  for (let at = 1; at < words.length; at++) {
    const lines = [words.slice(0, at).join(' '), words.slice(at).join(' ')];
    const longest = Math.max(...lines.map((line) => line.length));
    if (longest < shortest) { shortest = longest; best = lines; }
  }
  return best;
}

function drawName(context: CanvasRenderingContext2D, name: string, colour: string): void {
  const font = (size: number) => `${/[\u0B80-\u0BFF]/.test(name) ? 600 : 400} ${size}px ${SERIF}`;
  context.fillStyle = colour;
  context.font = font(50);
  const lines = context.measureText(name).width <= 480 ? [name] : twoLines(name);
  let size = lines.length > 1 ? 40 : 50;
  context.font = font(size);
  while (size > 22 && lines.some((line) => context.measureText(line).width > 480)) context.font = font(--size);
  lines.forEach((line, index) => context.fillText(line, WIDTH / 2, lines.length > 1 ? 174 + index * 44 : 200, 490));
}

function drawBadge(context: CanvasRenderingContext2D, name: string, logo: StickerLook['logo'], fill: string, ink: string): void {
  const [x, y, radius] = [WIDTH / 2, 92, 42];
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = logo ? '#fff' : fill;
  context.fill();
  if (logo) {
    context.clip();
    const scale = Math.max((radius * 2) / logo.width, (radius * 2) / logo.height);
    context.drawImage(logo, x - (logo.width * scale) / 2, y - (logo.height * scale) / 2, logo.width * scale, logo.height * scale);
  } else {
    context.fillStyle = ink;
    context.font = `400 46px ${SERIF}`;
    context.fillText([...name.trim()][0]?.toUpperCase() ?? '', x, y + 16);
  }
  context.restore();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.stroke();
}

/** Draws one sticker `width` pixels wide, with `bleed` pixels of background around it. */
export function drawSticker(context: CanvasRenderingContext2D, sticker: Sticker, look: StickerLook, width: number, options: { bleed?: number; withCode?: boolean } = {}): void {
  const { bleed = 0, withCode = true } = options;
  const scale = width / WIDTH;
  const edge = bleed / scale;
  const dark = look.design === 'royal';
  const line = look.design === 'plain' ? INK : GOLD;
  const title = look.design === 'royal' ? '#ecd39a' : look.design === 'ivory' ? look.deep : INK;
  const text = dark ? '#fff' : INK;

  context.save();
  context.setTransform(scale, 0, 0, scale, bleed, bleed);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  let ground: string | CanvasGradient = look.design === 'ivory' ? '#fbf6e9' : '#fff';
  if (dark) {
    ground = context.createRadialGradient(WIDTH / 2, 200, 40, WIDTH / 2, 400, 700);
    ground.addColorStop(0, look.theme);
    ground.addColorStop(1, look.deep);
  }
  context.fillStyle = ground;
  context.fillRect(-edge, -edge, WIDTH + edge * 2, HEIGHT + edge * 2);

  context.strokeStyle = line;
  context.lineWidth = 3;
  context.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48);
  if (look.design !== 'plain') {
    context.lineWidth = 1.2;
    context.strokeRect(33, 33, WIDTH - 66, HEIGHT - 66);
  }
  context.lineWidth = 3;
  drawBadge(context, sticker.name, look.logo, dark ? INK : look.design === 'ivory' ? look.deep : '#fff', dark || look.design === 'ivory' ? '#ecd39a' : INK);
  drawName(context, sticker.name, title);

  const { x, y, size } = panel(sticker.table);
  context.fillStyle = '#fff';
  context.fillRect(x, y, size, size);
  context.lineWidth = 2.5;
  context.strokeRect(x - 5, y - 5, size + 10, size + 10);
  if (withCode) {
    const code = codeArea(sticker);
    context.fillStyle = INK;
    context.beginPath();
    for (const [column, row, length] of code.runs) context.rect(code.x + column * code.module, code.y + row * code.module, length * code.module, code.module);
    context.fill();
  }

  const below = y + size;
  context.fillStyle = text;
  context.font = `600 36px ${SANS}`;
  context.fillText(SCAN_EN, WIDTH / 2, below + 52, 500);
  context.font = `500 25px ${SANS}`;
  context.fillText(SCAN_TA, WIDTH / 2, below + 92, 500);
  if (sticker.table) {
    context.font = `700 40px ${SANS}`;
    const label = `Table ${sticker.table}`;
    const wide = Math.min(480, context.measureText(label).width + 64);
    context.fillStyle = look.design === 'plain' ? '#fff' : GOLD;
    context.fillRect((WIDTH - wide) / 2, 710, wide, 66);
    if (look.design === 'plain') context.strokeRect((WIDTH - wide) / 2, 710, wide, 66);
    context.fillStyle = INK;
    context.fillText(label, WIDTH / 2, 757, wide - 20);
  }
  context.restore();
}

async function render(sticker: Sticker, look: StickerLook, size: { width: number; height: number; dpi: number }, options: { bleed: number; withCode: boolean; type: 'image/png' | 'image/jpeg' }) {
  const perMm = size.dpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((size.width + options.bleed * 2) * perMm);
  canvas.height = Math.round((size.height + options.bleed * 2) * perMm);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  drawSticker(context, sticker, look, size.width * perMm, { bleed: options.bleed * perMm, withCode: options.withCode });
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((made) => (made ? resolve(made) : reject(new Error('Could not create the image'))), options.type, 0.95));
  return { blob, width: canvas.width, height: canvas.height };
}

export async function stickerPng(sticker: Sticker, look: StickerLook, size: StickerSize): Promise<Blob> {
  await loadStickerFonts(sticker.name);
  return (await render(sticker, look, STICKER_SIZES[size], { bleed: 0, withCode: true, type: 'image/png' })).blob;
}

/** Which sticker goes on each place of each A4 sheet. One sticker alone fills its sheet with copies. */
export function sheetPlan(stickers: number, size: StickerSize): number[][] {
  const { across, down } = STICKER_SIZES[size];
  const places = across * down;
  if (stickers === 1) return [Array<number>(places).fill(0)];
  return Array.from({ length: Math.ceil(stickers / places) }, (_, sheet) =>
    Array.from({ length: Math.min(places, stickers - sheet * places) }, (_place, index) => sheet * places + index));
}

/** `sheet` is A4 with cutting lines. `shop` has one sticker on each page, with extra colour to cut through. */
export async function stickerPdf(stickers: Sticker[], look: StickerLook, sizeName: StickerSize, kind: 'sheet' | 'shop'): Promise<Blob> {
  const size = STICKER_SIZES[sizeName];
  const bleed = kind === 'shop' ? BLEED : 0;
  if (stickers[0]) await loadStickerFonts(stickers[0].name);
  const images: PdfImage[] = [];
  // One at a time: fifty large canvases at once are too much for a phone.
  for (const sticker of stickers) {
    const { blob, width, height } = await render(sticker, look, size, { bleed, withCode: false, type: 'image/jpeg' });
    images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width, height });
  }
  const unit = size.width / WIDTH;
  const place = (index: number, x: number, y: number): PdfItem[] => {
    const sticker = stickers[index];
    if (!sticker) return [];
    const code = codeArea(sticker);
    return [{
      image: index, x, y, width: size.width + bleed * 2, height: size.height + bleed * 2,
      code: { runs: code.runs, x: x + bleed + code.x * unit, y: y + bleed + code.y * unit, module: code.module * unit },
    }];
  };
  const left = (A4.width - size.width * size.across - GAP * (size.across - 1)) / 2;
  const top = (A4.height - size.height * size.down - GAP * (size.down - 1)) / 2;
  const pages: PdfPage[] = kind === 'shop'
    ? stickers.map((_, index) => ({ width: size.width + bleed * 2, height: size.height + bleed * 2, bleed, cutLines: false, items: place(index, 0, 0) }))
    : sheetPlan(stickers.length, sizeName).map((sheet) => ({
      ...A4, bleed: 0, cutLines: true,
      items: sheet.flatMap((index, at) => place(index, left + (at % size.across) * (size.width + GAP), top + Math.floor(at / size.across) * (size.height + GAP))),
    }));
  return new Blob([makePdf(images, pages)], { type: 'application/pdf' });
}
