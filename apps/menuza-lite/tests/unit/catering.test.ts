import { describe, expect, it } from 'vitest';
import { layLeaf, RATIO } from '../../src/publicMenu/leafLayout';
import { cateringStrings } from '../../src/publicMenu/cateringStrings';
import { createTestApi } from '../support/renderApp';
import type { PublicMenu } from '../../src/types';
import {
  cateringOffers, choose, dateProblem, decodePlan, EMPTY_PLAN, encodePlan, indianDay, membersProblem, parseMembers, planChanges, quote, readPlan, updated, type Offer, type Plan,
} from '../../src/utils/catering';
import { cateringPath } from '../../src/utils/links';
import { buildCateringMessage } from '../../src/utils/whatsapp';

const menuOf = async (slug: string) => (await createTestApi().publicMenu.get(slug)) as PublicMenu;
const offer = async (name: string, slug = 'kaveri-catering') => cateringOffers(await menuOf(slug)).find((row) => row.nameEn === name) as Offer;

describe('what is offered', () => {
  it('follows the mode, and never uses one price for the other', async () => {
    const menu = await menuOf('marina-spice');
    expect((await offer('Chicken Biryani', 'marina-spice')).perGuest).toBe(160);
    expect(cateringOffers(menu).some((row) => row.nameEn === 'Filter Coffee')).toBe(false);
    // Sold out today does not matter for a function next month, but a caterer's switched-off dish is off.
    const soldOut = { ...menu, items: menu.items.map((item) => ({ ...item, available: false })) };
    expect(cateringOffers(soldOut)).toHaveLength(cateringOffers(menu).length);
    expect(cateringOffers({ ...soldOut, business: { ...menu.business, catering: 'only' } })).toEqual([]);
    expect(cateringOffers({ ...menu, business: { ...menu.business, catering: 'off' } })).toEqual([]);
    expect(cateringOffers({ ...menu, business: { ...menu.business, catering: 'only' } }).find((row) => row.nameEn === 'Chicken Biryani')?.perGuest).toBe(260);
  });
});

describe('members and date', () => {
  it.each([['150', 150], [' 1,500 ', 1500], ['', null], ['0', null], ['12.5', null], ['many', null], ['-5', null]])('reads "%s" as %s', (text, members) => {
    expect(parseMembers(text)).toBe(members);
  });
  it('asks for the number and keeps to the limits', () => {
    expect(['', 'abc', '49', '50', '10,000', '10001'].map((text) => membersProblem(text, 50))).toEqual(['missing', 'missing', 'few', null, null, 'many']);
  });
  it('counts the days of notice in India', () => {
    // 1 January, 1:00 at night in Chennai; still 31 December in London.
    const now = Date.parse('2026-12-31T19:30:00Z');
    expect(indianDay(now)).toBe('2027-01-01');
    expect(['', '2027-01-03', '2027-01-04', '2029-06-01', '2027-02-31', 'soon'].map((date) => dateProblem(date, 3, now))).toEqual([null, 'soon', null, 'far', 'unreadable', 'unreadable']);
  });
});

it('adds up in paise', async () => {
  const dishes = [{ ...choose(await offer('Idli')), perGuest: 10.1 }, { ...choose(await offer('Sambar')), perGuest: 20.2 }];
  const quotation = quote(dishes, 333);
  expect(quotation.perGuest).toBe(30.3);
  expect(quotation.lines.map((line) => line.amount)).toEqual([3363.3, 6726.6]);
  expect(quotation.total).toBe(10089.9);
});

describe('a shared leaf', () => {
  it('comes back the same without the note, at the prices of the menu', async () => {
    const offers = cateringOffers(await menuOf('kaveri-catering'));
    const plan: Plan = { members: '1,500', date: '2027-02-14', meal: 'lunch', occasion: 'wedding', dishes: offers.slice(0, 3).map((row) => ({ ...choose(row), perGuest: 1 })), note: 'Call Meena 98400 12345' };
    const link = encodePlan(plan);
    expect(link).not.toMatch(/Meena|98400/);
    expect(decodePlan(`#${link}`, offers)).toEqual({ ...plan, members: '1500', dishes: offers.slice(0, 3).map(choose), note: '' });
  });
  it('is short with real ids, and names what is gone', async () => {
    const idli = { ...(await offer('Idli')), id: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed' };
    const link = encodePlan({ ...EMPTY_PLAN, members: '60', dishes: [choose(idli)] });
    expect(link).toBe('members=60&dishes=1b9d6bcd');
    expect(decodePlan(link, [idli])?.dishes).toEqual([choose(idli)]);
    const later = decodePlan(link, []);
    expect(planChanges(later?.dishes ?? [], [])).toEqual([{ kind: 'gone', dish: { id: '1b9d6bcd', perGuest: 0, nameEn: '', nameTa: '' } }]);
  });
  it('takes nothing strange from a link or from storage', () => {
    expect(decodePlan('#section', [])).toBeNull();
    expect(decodePlan('#dishes=&members=-3&date=2027-99-99&meal=<b>&for=x', [])).toEqual(EMPTY_PLAN);
    for (const saved of [null, 'x', '7', '{"dishes":[{"id":1}],"members":5,"date":"no","meal":"tea"}']) expect(readPlan(saved)).toEqual(EMPTY_PLAN);
  });
});

it('finds new prices and dropped dishes, and brings the leaf up to date', async () => {
  const [idli, sambar] = [await offer('Idli'), await offer('Sambar')];
  const dishes = [idli, sambar].map(choose);
  const now = [{ ...idli, perGuest: 30 }];
  expect(planChanges(dishes, now)).toEqual([{ kind: 'price', dish: choose(idli), now: 30 }, { kind: 'gone', dish: choose(sambar) }]);
  expect(updated(dishes, now)).toEqual([{ ...choose(idli), perGuest: 30 }]);
  expect(planChanges(updated(dishes, now), now)).toEqual([]);
});

it('writes an enquiry that never says anything is booked', async () => {
  const quotation = quote([choose(await offer('Vegetable Biryani'))], 1500);
  expect(buildCateringMessage({ restaurantName: 'Kaveri Catering', members: 1500, occasion: 'Wedding', date: null, meal: null, quotation, note: ' near\nthe hall ' })).toBe([
    'Hello Kaveri Catering,', 'I would like to ask about catering. This is an enquiry, not a confirmed order.',
    'Number of members: 1,500\nOccasion: Wedding\nDate: Not decided\nMeal: Not decided', '1. Vegetable Biryani: ₹90 x 1,500 = ₹1,35,000',
    'Price per person: ₹90\nApproximate total: ₹1,35,000', 'Note: near the hall', 'Please confirm the final price, the date and what is available.',
  ].join('\n\n'));
});

describe('the leaf', () => {
  const dishes = (mains: number, sides: number) => [...Array.from({ length: mains }, (_, i) => ({ nameEn: `Rice ${i}` })), ...Array.from({ length: sides }, (_, i) => ({ nameEn: `Curry ${i}` }))];
  it('serves every number of dishes without overlap or running off the edge', () => {
    for (let mains = 0; mains <= 14; mains++) {
      for (let sides = 0; sides <= 26; sides++) {
        const { served, left } = layLeaf(dishes(mains, sides));
        expect(served.length + left).toBe(mains + sides);
        for (const [i, a] of served.entries()) {
          expect(a.x - a.size / 2).toBeGreaterThan(3);
          expect(a.x + a.size / 2).toBeLessThan(83);
          for (const b of served.slice(i + 1)) expect(Math.hypot(a.x - b.x, (a.y - b.y) / RATIO), `${mains}+${sides}`).toBeGreaterThan((a.size + b.size) / 2 - 0.5);
        }
      }
    }
    expect(layLeaf(dishes(3, 21)).left).toBe(0);
  });
  it('puts rice at the bottom and sides at the top', () => {
    const { served } = layLeaf([{ nameEn: 'Sambar' }, { nameEn: 'Veg Biryani' }]);
    expect(served.map(({ dish, y }) => [dish.nameEn, y < 50])).toEqual([['Sambar', true], ['Veg Biryani', false]]);
  });
});

it('has the catering address with and without a table, and every text in both languages', () => {
  expect([cateringPath('a-b'), cateringPath('a-b', 'T1')]).toEqual(['/m/a-b/catering', '/m/a-b/catering?table=T1']);
  const { en, ta } = cateringStrings;
  for (const key of Object.keys(en) as (keyof typeof en)[]) if (typeof ta[key] === 'string') expect(ta[key], key).toMatch(/[\u0B80-\u0BFF]/);
});
