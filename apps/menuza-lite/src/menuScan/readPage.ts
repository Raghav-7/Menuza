import { cleanPage, isDark, type Grey } from './clean';
import { cut, EDGE, straighten, type Engine } from './engine';
import { around, findColumns, readPrice, titleBottom, toLines, toRows, type Box, type Row, type Word } from './layout';

export interface ReadRow extends Box {
  words: Word[];
  prices: string[];
  /** What each price may be instead: the other reading, or the number with or without what may be a rupee sign. */
  others: (string | null)[];
  /** The empty part between the name and the price, if both are there. */
  gap: { from: number; to: number } | null;
  /** The two readings of the price agree and both are sure. */
  priceSure: boolean;
}
export interface ReadPage {
  rows: ReadRow[];
  /** The page is turned by this many radians about its middle before the places of the rows fit. */
  angle: number;
  width: number;
  height: number;
}

const SURE = 70;

export function readPage(picture: Grey, engine: Engine, onProgress: (share: number) => void = () => undefined): ReadPage {
  const dark = isDark(picture);
  const priced = ({ rows }: ReadPage) => rows.filter(({ prices }) => prices.length).length;
  const page = readAs(picture, dark, engine, onProgress);
  if (priced(page) >= 2) return page;
  // Hardly anything found: it may be light print on dark paper after all, or the other way round.
  const other = readAs(picture, !dark, engine, onProgress);
  return priced(other) > priced(page) ? other : page;
}

function readAs(picture: Grey, dark: boolean, engine: Engine, onProgress: (share: number) => void): ReadPage {
  let page = cleanPage(picture, dark);
  onProgress(0.15);
  const tilt = engine.tilt(page);
  // More than this is not a tilted card but a wrong guess.
  const angle = Math.abs(tilt) > 0.004 && Math.abs(tilt) < 0.35 ? -tilt : 0;
  if (angle) page = straighten(page, angle);
  // On a page that is still not level, a price can stand beside the wrong dish.
  const level = !angle || Math.abs(engine.tilt(page)) < 0.012;
  onProgress(0.25);
  const whole = { x0: 0, y0: 0, x1: page.width, y1: page.height };
  let words = readWords(page, whole, engine);
  const columns = findColumns(words);
  // Beside each other, the lines of two columns are at different heights. Alone, each column reads better.
  if (columns.length) {
    const top = titleBottom(words, columns);
    words = [...columns, page.width].flatMap((end, index) => {
      const start = Math.max(0, columns[index - 1] ?? 0);
      return readWords(page, { x0: start, x1: end, y0: top, y1: page.height }, engine);
    });
  }
  onProgress(0.7);
  const rows = toRows(words, columns);
  const read = rows.map((row, index) => {
    onProgress(0.7 + (0.3 * index) / rows.length);
    return { row, ...checkPrice(row, page, engine) };
  });
  const signs = rupeeAsDigit(read.flatMap(({ row, prices }) => prices.map((text, at) => ({ text, marked: Boolean(row.prices[at]?.signed) }))));
  const anySign = read.some(({ row }) => row.prices.some(({ signed }) => signed));
  return {
    rows: read.map(({ row, prices, others, priceSure, ...rest }, index) => {
      const near = read.slice(Math.max(0, index - 4), index + 5).filter((_, at) => at !== index - Math.max(0, index - 4)).flatMap((other) => other.prices.map(Number));
      const result: ReadRow = { ...rest, prices: [], others: [], priceSure: priceSure && level && !row.crowded };
      prices.forEach((price, at) => {
        const short = withoutFirst(price);
        const signed = Boolean(row.prices[at]?.signed);
        if (signs !== null && !signed) result.priceSure = false;
        const maybeSign = short !== null && !signed && (anySign || signs?.includes(price.charAt(0)) || outOfLine(Number(price), Number(short), near));
        if (maybeSign) result.priceSure = false;
        // On a card that shows the sign, a price without one has most likely turned it into a digit.
        const shorter = maybeSign && signs !== null;
        result.prices.push(shorter ? short : price);
        result.others.push(shorter ? price : maybeSign ? short : others[at] ?? null);
      });
      return result;
    }),
    angle, width: page.width, height: page.height,
  };
}

/** "245" as "45", if the "2" can be a rupee sign. */
function withoutFirst(price: string): string | null {
  return /^[2378][1-9]\d/.test(price) ? price.slice(1) : null;
}

/** Far above the prices around it, while the number without its first digit is like them. */
function outOfLine(price: number, short: number, near: number[]): boolean {
  if (near.length < 3) return false;
  const usual = [...near].sort((a, b) => a - b)[Math.floor(near.length / 2)] ?? 0;
  return price > usual * 3 && short < usual * 3 && short > usual / 3;
}

/** Reads a part of the page. A long strip is read in pieces that overlap, because small print gets lost in one go. */
function readWords(page: Grey, box: Box, engine: Engine): Word[] {
  const wide = box.x1 - box.x0;
  const high = box.y1 - box.y0;
  const read = (y0: number, y1: number) => engine.readPage(cut(page, { ...box, y0, y1 }, 1))
    .map((word) => ({ ...word, x0: word.x0 + Math.floor(box.x0) - EDGE, x1: word.x1 + Math.floor(box.x0) - EDGE, y0: word.y0 + Math.floor(y0) - EDGE, y1: word.y1 + Math.floor(y0) - EDGE }));
  // Measured against the page: a narrow column of an ordinary page is not a strip.
  if (page.height <= page.width * 2 || high <= wide * 2) return read(box.y0, box.y1);
  const count = Math.ceil(high / (page.width * 1.4));
  const overlap = page.width * 0.12;
  const ends = Array.from({ length: count - 1 }, (_, index) => emptiest(page, box, box.y0 + (high * (index + 1)) / count, overlap / 2));
  return [...ends, box.y1].flatMap((end, index) => {
    const start = ends[index - 1] ?? box.y0;
    // Each line belongs to the piece that holds its middle.
    return toLines(read(Math.max(box.y0, start - overlap), Math.min(box.y1, end + overlap))).filter((line) => {
      const { y0, y1 } = around(line);
      return (y0 + y1) / 2 >= start && (y0 + y1) / 2 < end;
    }).flat();
  });
}

/** The height near `y` with the least print, so that no line lies across the join. */
function emptiest({ data, width, height }: Grey, box: Box, y: number, reach: number): number {
  let best = { y: Math.round(y), ink: Infinity };
  for (let at = Math.max(0, Math.round(y - reach)); at < Math.min(height, y + reach); at += 1) {
    let ink = 0;
    for (let x = Math.floor(box.x0); x < Math.min(width, box.x1); x += 1) if ((data[at * width + x] ?? 255) < 140) ink += 1;
    if (ink < best.ink) best = { y: at, ink };
  }
  return best.y;
}

/** On a card with a rupee sign before each price, a "2" or "7" in front may be that sign. Gives the digits it may have become, '' if unknown, or null if there is no such sign. */
function rupeeAsDigit(prices: { text: string; marked: boolean }[]): string | null {
  const marked = prices.filter((price) => price.marked).length;
  if (marked >= 2 && marked >= prices.length * 0.3) return marked >= prices.length * 0.6 ? '2378' : '';
  // The same sign may come back as a "2" here and a "3" there.
  if (prices.length >= 6 && prices.filter(({ text }) => withoutFirst(text)).length >= prices.length * 0.9) return '2378';
  const digit = [...'2378'].find((start) => prices.filter(({ text }) => text.startsWith(start)).length >= prices.length * 0.75);
  if (prices.length < 4 || !digit) return null;
  return prices.length >= 6 ? digit : '';
}

/** Leaves out the rupee sign: the box from the first of the last `count` signs on. Null if they cannot be told apart. */
function withoutMark(page: Grey, box: Box, count: number, wideMark: boolean): Box | null {
  const [x0, x1] = [Math.max(0, Math.floor(box.x0)), Math.min(page.width, Math.ceil(box.x1))];
  const signs: { from: number; to: number }[] = [];
  let open = false;
  for (let x = x0; x < x1; x += 1) {
    let ink = false;
    for (let y = Math.max(0, Math.floor(box.y0)); y < Math.min(page.height, box.y1); y += 1) if ((page.data[y * page.width + x] ?? 255) < 140) ink = true;
    if (ink && open) (signs.at(-1) ?? { to: 0 }).to = x;
    else if (ink) signs.push({ from: x, to: x });
    open = ink;
  }
  const digits = signs.slice(-count);
  const before = signs.slice(0, -count);
  const [first, start, end] = [digits[0], before[0], before.at(-1)];
  if (!first || !start || !end || digits.length < count) return null;
  // More than a sign wide: a digit is hiding in it.
  if (!wideMark && end.to - start.from > Math.max(...digits.map(({ from, to }) => to - from)) * 1.5) return null;
  return { ...box, x0: (end.to + first.from) / 2 };
}

/** Reads each price again, larger and with digits only. A price that was read once, or differently, is for the owner to check. */
function checkPrice(row: Row, page: Grey, engine: Engine): ReadRow {
  const { x0, y0, x1, y1, words, prices, priceBox } = row;
  const last = words.at(-1);
  const start = prices[0]?.x0 ?? priceBox?.x0;
  const place = { x0, y0, x1, y1, gap: last && start !== undefined && start > last.x1 ? { from: last.x1, to: start } : null };
  const again = (box: Box, high: number) => {
    const found = engine.readDigits(cut(page, box, high / Math.max(8, box.y1 - box.y0)));
    return { price: readPrice(found.map(({ text }) => text).join('')), sure: Math.min(100, ...found.map(({ sure }) => sure)) };
  };
  if (!prices.length) {
    const only = priceBox && again(priceBox, 60);
    const name = words.filter((word) => priceBox && word.x0 < priceBox.x0);
    // What stood in the price's place was not part of the name.
    return only?.price && only.sure >= 40 && name.length ? { ...place, words: name, prices: [only.price], others: [], priceSure: false } : { ...place, words, prices: [], others: [], priceSure: false };
  }
  let priceSure = true;
  const others: (string | null)[] = [];
  const checked = prices.map((price) => {
    const [side, above] = [(price.y1 - price.y0) * 0.3, (price.y1 - price.y0) * 0.25];
    const whole = { x0: price.x0 - side, x1: price.x1 + side, y0: price.y0 - above, y1: price.y1 + above };
    const box = price.mark ? withoutMark(page, whole, price.text.length, /[a-z\u0B80-\u0BFF]{2}/i.test(price.mark)) : whole;
    // Below ten, a digit was probably lost.
    if (Number(price.text) < 10) priceSure = false;
    if (!box) {
      priceSure = false;
      others.push(again(whole, 60).price);
      return price.text;
    }
    const readings = [again(box, 60), again(box, 92)] as const;
    const [second, third] = readings;
    if (price.sure < SURE || readings.some((reading) => reading.price !== price.text || reading.sure < SURE)) priceSure = false;
    // Two readings against one.
    const best = second.price && second.price === third.price ? second.price : price.text;
    others.push([price.text, second.price, third.price].find((other) => other && other !== best) ?? null);
    return best;
  });
  return { ...place, words, prices: checked, others: others.map((other, at) => (other === checked[at] ? null : other)), priceSure };
}
