import type { PublicCategory, PublicItem, PublicMenu } from '../types';
import type { Quantities } from './useCart';

export interface MenuSection { category: PublicCategory; items: PublicItem[] }

const plain = (text: string) => text.normalize('NFC').toLowerCase();

/** Dishes grouped by category, keeping those that match every word typed. Empty groups are left out. */
export function buildSections(menu: PublicMenu, query: string, vegOnly: boolean): MenuSection[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const matches = (item: PublicItem) => {
    if (vegOnly && item.foodType !== 'veg') return false;
    if (!words.length) return true;
    const text = plain([item.nameEn, item.nameTa, item.descriptionEn, item.descriptionTa].join(' '));
    return words.every((word) => text.includes(word));
  };
  return menu.categories
    .map((category) => ({ category, items: menu.items.filter((item) => item.categoryId === category.id && matches(item)) }))
    .filter((section) => section.items.length > 0);
}

export interface CartLine { item: PublicItem; quantity: number }

export function cartLines(menu: PublicMenu, quantities: Quantities): CartLine[] {
  return Object.entries(quantities).flatMap(([id, quantity]) => {
    const item = menu.items.find((candidate) => candidate.id === id);
    return item?.available ? [{ item, quantity }] : [];
  });
}

export type CartChange =
  | { kind: 'price'; id: string; item: PublicItem; from: number; to: number }
  | { kind: 'soldOut'; id: string; item: PublicItem }
  /** `item` is null when the dish went before this page was loaded, so its name is unknown. */
  | { kind: 'removed'; id: string; item: PublicItem | null };

/** What differs, for the dishes in the cart, between the menu the customer saw and the latest one. */
export function findChanges(seen: PublicMenu, latest: PublicMenu, quantities: Quantities): CartChange[] {
  return Object.keys(quantities).flatMap((id): CartChange[] => {
    const before = seen.items.find((item) => item.id === id) ?? null;
    const now = latest.items.find((item) => item.id === id);
    if (!now) return [{ kind: 'removed', id, item: before }];
    if (!now.available) return [{ kind: 'soldOut', id, item: now }];
    return before && before.price !== now.price ? [{ kind: 'price', id, item: now, from: before.price, to: now.price }] : [];
  });
}

/** Adds newly found changes to ones the customer has not acknowledged yet, one entry per dish. */
export function mergeChanges(pending: CartChange[], found: CartChange[]): CartChange[] {
  const byDish = new Map(pending.map((change) => [change.id, change]));
  for (const change of found) {
    const earlier = byDish.get(change.id);
    const merged = change.kind === 'price' && earlier?.kind === 'price' ? { ...change, from: earlier.from } : change;
    if (merged.kind === 'price' && merged.from === merged.to) byDish.delete(change.id);
    else byDish.set(change.id, merged);
  }
  return [...byDish.values()];
}
