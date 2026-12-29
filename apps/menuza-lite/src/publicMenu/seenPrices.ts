import type { PublicMenu } from '../types';
import type { CartChange } from './menuModel';
import { readSession, sessionKey, writeSession } from './session';
import type { Quantities } from './useCart';

/** The menu with the prices this customer last saw for the dishes in their order, to compare after a reload. */
export function asLastSeen(menu: PublicMenu): PublicMenu {
  let seen: Partial<Record<string, unknown>> = {};
  try {
    const saved: unknown = JSON.parse(readSession(sessionKey(menu.business.slug, 'prices')) ?? 'null');
    if (typeof saved === 'object' && saved !== null) seen = { ...saved };
  } catch {
    // Damaged data: nothing to compare with.
  }
  const withSeenPrice = <T extends { id: string; price: number }>(row: T): T => {
    const price = seen[row.id];
    return typeof price === 'number' && Number.isFinite(price) && price >= 0 ? { ...row, price } : row;
  };
  return { ...menu, items: menu.items.map(withSeenPrice), combos: menu.combos.map(withSeenPrice) };
}

/** A change the customer has not accepted yet still counts as unseen. Never used to work out a total. */
export function saveSeenPrices(menu: PublicMenu, quantities: Quantities, pending: CartChange[]): void {
  const waiting = new Map(pending.flatMap((change) => (change.kind === 'price' ? [[change.id, change.from] as const] : [])));
  const seen = [...menu.items, ...menu.combos].filter((item) => quantities[item.id]).map((item) => [item.id, waiting.get(item.id) ?? item.price]);
  writeSession(sessionKey(menu.business.slug, 'prices'), JSON.stringify(Object.fromEntries(seen)));
}
