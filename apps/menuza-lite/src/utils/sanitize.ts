import DOMPurify from 'dompurify';
import { Category, MenuItem } from '../types';

export const REQUIRED_TEMPLATE_SLOTS = ['{{shop_name}}', '{{categories}}', '{{items_loop}}', '{{lang_switcher}}'];

export function validateTemplateSlots(html: string): boolean {
  return REQUIRED_TEMPLATE_SLOTS.every((slot) => html.includes(slot));
}

export function sanitizeTemplateHtml(rawHtml: string): string {
  return DOMPurify.sanitize(rawHtml, {
    WHOLE_DOCUMENT: true,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover']
  });
}

export function renderTemplateWithData(
  html: string,
  shopTitle: string,
  categories: Category[],
  items: MenuItem[]
): string {
  const safe = sanitizeTemplateHtml(html);
  const catsHtml = categories.map((c) => c.en).join(' &bull; ');
  const itemsHtml = items
    .slice(0, 5)
    .map(
      (i) =>
        `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e2e8f0;">
          <div><strong>${i.en}</strong><div style="font-size:12px;color:#64748b;">${i.description}</div></div>
          <strong>₹${i.price}</strong>
        </div>`
    )
    .join('');

  return safe
    .replaceAll('{{shop_name}}', shopTitle)
    .replaceAll('{{categories}}', catsHtml)
    .replaceAll('{{items_loop}}', itemsHtml)
    .replaceAll('{{lang_switcher}}', 'English | தமிழ்');
}
