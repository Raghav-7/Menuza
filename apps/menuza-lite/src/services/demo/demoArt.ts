/** Drawings for the sample dishes. Files, not data in the script, because the page may only fetch from its own address. */
const FILES = import.meta.glob<string>('../../assets/dishes/*.svg', { eager: true, query: '?url&no-inline', import: 'default' });
const PHOTOS = import.meta.glob<string>('../../gallery/photos/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
const FOLDER = 'demo/';

/** The address of a sample dish's drawing or library photo, or null for any other picture. */
export function drawnUrl(path: string): string | null {
  const name = path.slice(FOLDER.length);
  return path.startsWith(FOLDER) ? (PHOTOS[`../../gallery/photos/${name}`] ?? FILES[`../../assets/dishes/${name}`] ?? null) : null;
}
