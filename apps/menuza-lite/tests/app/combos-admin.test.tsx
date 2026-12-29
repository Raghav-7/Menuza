import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { MenuzaApi } from '../../src/services/api';
import { createTestApi, renderApp, signIn } from '../support/renderApp';

const MARINA = 'demo-marina';
let api: MenuzaApi;
beforeEach(() => { api = createTestApi(); });

describe('combos page', () => {
  beforeEach(() => signIn(api));

  it('adds a combo and shows what customers save', async () => {
    const { user } = renderApp('/dashboard/combos', api);
    await user.click(await screen.findByRole('button', { name: 'Add a combo' }));
    const form = screen.getByRole('dialog', { name: 'Add a combo' });
    await user.click(within(form).getByRole('button', { name: 'Add combo' }));
    expect(within(form).getByLabelText('Name in English')).toHaveFocus();
    expect(within(form).getByText('Add at least 2 dishes.')).toBeVisible();

    await user.type(within(form).getByLabelText('Name in English'), 'Dosa for two');
    await user.selectOptions(within(form).getByLabelText('Dishes in this combo'), within(form).getByRole('option', { name: /^Masala Dosa/ }));
    await user.click(within(form).getByRole('button', { name: 'Add to combo' }));
    await user.click(within(form).getByRole('button', { name: 'One more Masala Dosa' }));
    await user.type(within(form).getByLabelText('Combo price'), '200');
    expect(within(form).getByText('Bought separately: ₹220. Customers save ₹20.')).toBeVisible();
    await user.click(within(form).getByRole('button', { name: 'Add combo' }));
    expect(await screen.findByText('Dosa for two added.')).toBeVisible();
    expect(screen.getByText('2 x Masala Dosa')).toBeVisible();
    expect((await api.menu.listCombos(MARINA)).at(-1)).toMatchObject({ nameEn: 'Dosa for two', price: 200, enabled: true });
  });

  it('hides, warns about a deleted dish, repairs and deletes', async () => {
    const coffee = (await api.menu.listItems(MARINA)).find((item) => item.nameEn === 'Filter Coffee');
    await api.menu.deleteItem(coffee?.id ?? '');
    const { user } = renderApp('/dashboard/combos', api);
    expect(await screen.findByText(/A dish in this combo was deleted/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Edit Lunch Combo' }));
    await user.click(screen.getByRole('button', { name: 'One more Chicken Biryani' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByText(/A dish in this combo was deleted/)).not.toBeInTheDocument());

    await user.click(screen.getByRole('switch', { name: 'Lunch Combo: shown on menu' }));
    await waitFor(async () => expect((await api.menu.listCombos(MARINA))[0]).toMatchObject({ enabled: false }));
    await user.click(screen.getByRole('button', { name: 'Edit Lunch Combo' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete combo' }));
    expect(await screen.findByText('No combos yet')).toBeVisible();
  });
});

describe('colour and review link', () => {
  beforeEach(() => signIn(api));

  it('saves them, says when a darker shade is used, and refuses other sites', async () => {
    const { user } = renderApp('/dashboard/settings', api);
    await user.click(await screen.findByRole('radio', { name: 'Your own colour' }));
    fireEvent.input(screen.getByLabelText('Choose your colour'), { target: { value: '#ffd400' } });
    expect(screen.getByText(/uses this darker shade/)).toBeVisible();
    const link = screen.getByLabelText(/Google review link/);
    fireEvent.change(link, { target: { value: 'https://example.com/review' } });
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText(/Paste the review link Google gives you/)).toBeVisible();
    fireEvent.change(link, { target: { value: 'g.page/r/abc/review' } });
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText('Settings saved.')).toBeVisible();
    expect(await api.business.getMine()).toMatchObject({ brandColor: '#ffd400', googleReviewUrl: 'https://g.page/r/abc/review' });
  });
});

describe('admin area', () => {
  it('opens for the Menuza team, finds a restaurant and pauses it', async () => {
    const { user, router } = renderApp('/login', api);
    await user.click(await screen.findByRole('button', { name: 'See the Menuza team’s view' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Restaurants' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/admin');
    await user.type(screen.getByLabelText('Search restaurants'), 'meena@');
    expect(screen.getByText('1 found.')).toBeInTheDocument();
    expect(screen.queryByText('Marina Spice Kitchen')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Pause / }));
    await user.click(await screen.findByRole('button', { name: 'Pause menu' }));
    expect(await screen.findByRole('button', { name: /^Switch on / })).toBeVisible();
    expect(await api.publicMenu.get('mylapore-coffee')).toBeNull();
    await user.click(screen.getByRole('link', { name: 'New accounts' }));
    expect(await screen.findByText('Kavya Selvam')).toBeVisible();
  });

  it('tells the owner of a paused menu, and sends them to their own dashboard', async () => {
    await signIn(api, 'priya@demo.menuza');
    await api.admin.setSuspended(MARINA, true);
    await signIn(api);
    const { router } = renderApp('/admin', api);
    expect(await screen.findByText('Your menu is paused.')).toBeVisible();
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(screen.queryByText(/Mylapore/)).not.toBeInTheDocument();
  });
});
