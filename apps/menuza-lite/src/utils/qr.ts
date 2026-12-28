import qrcode from 'qrcode-generator';

/** Blank modules around the code. Scanners need four. */
const QUIET = 4;

export interface QrLabel { title: string; subtitle: string }

function encode(url: string) {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  return qr;
}

/** One SVG path for the dark modules, on a grid of `size` units including the quiet zone. */
export function qrPath(url: string): { size: number; path: string } {
  const qr = encode(url);
  const count = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (!qr.isDark(row, column)) continue;
      let run = 1;
      while (column + run < count && qr.isDark(row, column + run)) run++;
      path += `M${column + QUIET} ${row + QUIET}h${run}v1h-${run}z`;
      column += run;
    }
  }
  return { size: count + QUIET * 2, path };
}

const FONT = "'Anek Tamil Variable', 'Noto Sans Tamil', 'Nirmala UI', system-ui, sans-serif";
const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** A standalone file with the label underneath, for a print shop. */
export function qrSvgFile(url: string, label: QrLabel): string {
  const { size, path } = qrPath(url);
  const scale = 1000 / size;
  // textLength only squeezes names that would otherwise run off the card.
  const fit = (text: string, perLetter: number) => (text.length * perLetter > 920 ? ' textLength="920" lengthAdjust="spacingAndGlyphs"' : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1180" width="1000" height="1180">`
    + `<rect width="1000" height="1180" fill="#fff"/><path transform="scale(${scale})" d="${path}" fill="#102c35"/>`
    + `<g fill="#102c35" text-anchor="middle" font-family="${FONT}">`
    + `<text x="500" y="1050" font-size="64" font-weight="700"${fit(label.title, 34)}>${escapeXml(label.title)}</text>`
    + `<text x="500" y="1125" font-size="44"${fit(label.subtitle, 23)}>${escapeXml(label.subtitle)}</text></g></svg>`;
}

export async function qrPngFile(url: string, label: QrLabel): Promise<Blob> {
  const { size, path } = qrPath(url);
  const canvas = document.createElement('canvas');
  // Whole pixels per module keep the edges sharp.
  const module = Math.ceil(1000 / size);
  const width = module * size;
  canvas.width = width;
  canvas.height = Math.round(width * 1.18);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#102c35';
  context.save();
  context.scale(module, module);
  context.fill(new Path2D(path));
  context.restore();
  context.textAlign = 'center';
  context.font = `700 ${width * 0.064}px ${FONT}`;
  context.fillText(label.title, width / 2, width * 1.05, width * 0.92);
  context.font = `400 ${width * 0.044}px ${FONT}`;
  context.fillText(label.subtitle, width / 2, width * 1.125, width * 0.92);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), 'image/png'));
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "T01", 5 -> T01..T05. Continues after codes already in use. */
export function nextTableCodes(existing: string[], count: number): string[] {
  const used = new Set(existing);
  const codes: string[] = [];
  for (let n = 1; codes.length < count; n++) {
    const code = `T${String(n).padStart(2, '0')}`;
    if (!used.has(code)) codes.push(code);
  }
  return codes;
}
