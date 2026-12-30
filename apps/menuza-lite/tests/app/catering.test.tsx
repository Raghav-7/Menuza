import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MenuzaApi } from '../../src/services/api';
import { indianDay } from '../../src/utils/catering';
import { createTestApi, memoryStorage, renderApp, signIn } from '../support/renderApp';

const MARINA = 'demo-marina';
let api: MenuzaApi;
let storage: ReturnType<typeof memoryStorage>;
beforeEach(() => {
  window.sessionStorage.clear();
  storage = memoryStorage();
  api = createTestApi(storage);
});
/** Works on the same data as the customer, from another device. */
async function owner(email = 'arun@demo.menuza') {
  const own = new Map<string, string>();
  const other = createTestApi({
    getItem: (key) => (key.endsWith('.session') ? own.get(key) ?? null : storage.getItem(key)),
    setItem: (key, value) => (key.endsWith('.session') ? void own.set(key, value) : storage.setItem(key, value)),
    removeItem: (key) => (key.endsWith('.session') ? void own.delete(key) : storage.removeItem(key)),
  });
  await signIn(other, email);
  return other;
}
const dishId = async (own: MenuzaApi, business: string, name: string) => (await own.menu.listItems(business)).find((item) => item.nameEn === name)?.id ?? '';
type User = ReturnType<typeof renderApp>['user'];
async function toDishes(user: User, members: string) {
  await user.type(await screen.findByLabelText('Number of members'), members);
  await user.click(screen.getByRole('button', { name: 'Choose dishes' }));
}
const pick = (user: User, name: string) => user.click(screen.getByRole('button', { name: new RegExp(`^(Veg|Non-veg) ?${name}`) }));
const toQuote = async (user: User) => user.click(screen.getAllByRole('button', { name: /Quotation/ }).at(-1) as HTMLElement);
const send = () => screen.getByRole('link', { name: 'Send on WhatsApp' });

describe('a customer', () => {
  it('must say how many people will eat before seeing dishes', async () => {
    const { user } = renderApp('/m/kaveri-catering?step=dishes', api);
    const members = await screen.findByLabelText('Number of members');
    expect(members).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Choose dishes' }));
    expect(screen.getByText('Enter the number of members, like 150.')).toBeVisible();
    await toDishes(user, '49');
    expect(screen.getByText('The smallest function we take is 50 members.')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Choose your dishes' })).not.toBeInTheDocument();
  });

  it('fills the leaf, sees every amount and sends an enquiry', async () => {
    const track = vi.spyOn(api.publicMenu, 'track');
    const { user } = renderApp('/m/kaveri-catering', api);
    await user.click(await screen.findByRole('radio', { name: 'Wedding' }));
    await toDishes(user, '200');
    await pick(user, 'Vegetable Biryani');
    await pick(user, 'Sambar');
    await pick(user, 'Rasam');
    const leaf = screen.getByRole('region', { name: 'Your banana leaf' });
    await user.click(within(leaf).getByRole('button', { name: 'Take Rasam off the leaf' }));
    expect(within(leaf).getAllByRole('button')).toHaveLength(2);
    expect(screen.getByText('₹22,000')).toBeVisible();
    await toQuote(user);
    expect(screen.getByRole('row', { name: /Vegetable Biryani/ })).toHaveTextContent('₹90 × 200₹18,000');
    expect(screen.getByRole('row', { name: /Price per person/ })).toHaveTextContent('₹110');
    expect(screen.getByRole('row', { name: /Approximate total/ })).toHaveTextContent('₹22,000');
    expect(screen.getByText(/This is an estimate, not a confirmed order/)).toBeVisible();
    await user.type(screen.getByLabelText('Note for Kaveri Catering (optional)'), 'No garlic');
    await waitFor(() => expect(send()).toHaveAttribute('href'));
    const text = new URL(send().getAttribute('href') ?? '').searchParams.get('text');
    expect(text).toContain('Number of members: 200\nOccasion: Wedding');
    expect(text).toContain('Approximate total: ₹22,000\n\nNote: No garlic');
    await user.click(send());
    expect(track.mock.calls.map(([event]) => event.type)).toEqual(['menu_open', 'whatsapp_click']);
    await user.click(screen.getByRole('button', { name: 'Start a new leaf' }));
    expect(await screen.findByLabelText('Number of members')).toHaveValue('');
  });

  it('cannot choose a day inside the notice period', async () => {
    const { user } = renderApp('/m/kaveri-catering', api);
    const date = await screen.findByLabelText('Date');
    await user.type(date, indianDay(Date.now(), 4));
    expect(screen.getByText(/Too soon\. The first date you can choose is/)).toBeVisible();
    await toDishes(user, '100');
    expect(screen.queryByRole('heading', { name: 'Choose your dishes' })).not.toBeInTheDocument();
    await user.clear(date);
    await user.type(date, indianDay(Date.now(), 5));
    await user.click(screen.getByRole('button', { name: 'Choose dishes' }));
    expect(screen.getByRole('heading', { name: 'Choose your dishes' })).toBeVisible();
  });

  it('hears about a new price and a dropped dish, and cannot send before accepting', async () => {
    const { user } = renderApp('/m/kaveri-catering', api);
    await toDishes(user, '100');
    for (const name of ['Idli', 'Sambar', 'Kesari']) await pick(user, name);
    const ravi = await owner('ravi@demo.menuza');
    await ravi.menu.updateItem(await dishId(ravi, 'demo-kaveri', 'Idli'), { price: 30 });
    await ravi.menu.updateItem(await dishId(ravi, 'demo-kaveri', 'Kesari'), { available: false });
    await toQuote(user);
    expect(await screen.findByText('Idli is now ₹30 per person. It was ₹25.')).toBeVisible();
    expect(screen.getByText('Kesari is no longer offered.')).toBeVisible();
    expect(send()).not.toHaveAttribute('href');
    await user.click(screen.getByRole('button', { name: 'OK, update my leaf' }));
    expect(screen.getByRole('row', { name: /Approximate total/ })).toHaveTextContent('₹5,000');
    expect(send()).toHaveAttribute('href');
  });

  it('sees the catering button beside a normal menu, and counts as one visit', async () => {
    const track = vi.spyOn(api.publicMenu, 'track');
    const { user } = renderApp('/m/marina-spice?table=T01', api);
    await user.click(await screen.findByRole('link', { name: 'Catering for functions' }));
    await toDishes(user, '30');
    // Filter Coffee has no price per person; Chicken Biryani has its own.
    expect(screen.queryByRole('button', { name: /Filter Coffee/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Chicken Biryani/ })).toHaveTextContent('₹160');
    await user.click(screen.getByRole('link', { name: 'Menu' }));
    expect(await screen.findByRole('button', { name: 'Open the menu' })).toBeVisible();
    expect(track.mock.calls.filter(([event]) => event.type === 'menu_open')).toHaveLength(1);
  });

  it('sees nothing of it when it is off or has no dishes', async () => {
    const own = await owner();
    await own.business.update(MARINA, { catering: 'off' });
    const first = renderApp('/m/marina-spice', api);
    expect(await screen.findByRole('button', { name: 'Open the menu' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Catering/ })).not.toBeInTheDocument();
    first.unmount();
    const second = renderApp('/m/marina-spice/catering', api);
    expect(await screen.findByRole('heading', { name: 'Catering is not offered here now' })).toBeVisible();
    second.unmount();
    await own.business.update(MARINA, { catering: 'also' });
    for (const item of await own.menu.listItems(MARINA)) await own.menu.updateItem(item.id, { guestPrice: null });
    renderApp('/m/marina-spice', api);
    expect(await screen.findByRole('button', { name: 'Open the menu' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Catering/ })).not.toBeInTheDocument();
  });

  it('opens a shared leaf at its quotation, and keeps later changes', async () => {
    const ravi = await owner('ravi@demo.menuza');
    const idli = await dishId(ravi, 'demo-kaveri', 'Idli');
    const { user, router } = renderApp(`/m/kaveri-catering#members=300&for=birthday&dishes=${idli}.gone-dish`, api);
    expect(await screen.findByRole('row', { name: /Approximate total/ })).toHaveTextContent('₹7,500');
    expect(screen.getByText('A dish in this link is no longer offered.')).toBeVisible();
    await waitFor(() => expect(router.state.location.hash).toBe(''));
    await user.click(screen.getByRole('button', { name: 'OK, update my leaf' }));
    await user.click(screen.getByRole('button', { name: 'Change dishes' }));
    await pick(user, 'Sambar');
    expect(screen.getByText('₹13,500')).toBeVisible();
  });
});

describe('an owner', () => {
  it('switches catering on, sets limits and gives dishes a price per person', async () => {
    const meena = await owner('meena@demo.menuza');
    await signIn(api, 'meena@demo.menuza');
    const { user } = renderApp('/dashboard/catering', api);
    expect(await screen.findByRole('radio', { name: 'No catering' })).toBeChecked();
    expect(screen.queryByText('What you accept')).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Catering beside our normal menu' }));
    const least = await screen.findByLabelText('Smallest number of members');
    await user.clear(least);
    await user.type(least, '0');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter a number from 1 to 10,000.')).toBeVisible();
    await user.clear(least);
    await user.type(least, '40');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await meena.business.getMine()).toMatchObject({ catering: 'also', cateringMinGuests: 40 }));
    expect(await screen.findByText(/No dish has a price per person yet/)).toBeVisible();
    const price = screen.getByLabelText('Degree Coffee: price per person in rupees');
    await user.type(price, 'x');
    await user.click(screen.getByRole('button', { name: 'Save prices' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter prices like 120 or 120.50.');
    await user.clear(price);
    await user.type(price, '18');
    await user.click(screen.getByRole('button', { name: 'Save prices' }));
    expect(await screen.findByText('Catering prices saved.')).toBeVisible();
    const coffee = (await meena.menu.listItems('demo-mylapore')).find((item) => item.nameEn === 'Degree Coffee');
    expect(coffee?.guestPrice).toBe(18);
    expect(coffee?.price).not.toBe(18);
    expect(screen.queryByText(/No dish has a price per person yet/)).not.toBeInTheDocument();
  });

  it('is asked before the meaning of every price changes', async () => {
    await signIn(api);
    const { user } = renderApp('/dashboard/catering', api);
    await user.click(await screen.findByRole('radio', { name: 'We only do catering' }));
    const question = screen.getByRole('dialog', { name: 'Show only the catering menu?' });
    await user.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(await api.business.getMine()).toMatchObject({ catering: 'also' });
    await user.click(screen.getByRole('radio', { name: 'We only do catering' }));
    await user.click(screen.getByRole('button', { name: 'Only catering' }));
    await waitFor(async () => expect(await api.business.getMine()).toMatchObject({ catering: 'only' }));
    expect(await screen.findByText(/everything on your Menu page that is switched on/)).toBeVisible();
  });
});
