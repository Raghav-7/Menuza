import { expect, test } from '@playwright/test';
import { DEMO_SLUG } from '../../src/services/demo/demoData';
import { blockWhatsApp, expectNoSidewaysScroll, whatsAppRequest } from './support';

const banner = /Sample data, saved only in this browser/;

test('the demo is labelled on every page, for owners and customers', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Open the demo dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  for (const path of ['/dashboard', '/dashboard/menu', '/dashboard/categories', '/dashboard/combos', '/dashboard/qr', '/dashboard/analytics', '/dashboard/settings', '/privacy', '/nothing-here', '/m/not-a-restaurant', `/m/${DEMO_SLUG}`]) {
    await page.goto(path);
    await expect(page.getByText(banner).first(), path).toBeVisible();
  }
  await page.goto('/dashboard/analytics');
  await expect(page.getByText('These figures include made-up sample activity.')).toBeVisible();
});

for (const width of [320, 360, 768, 1280]) {
  test(`every page fits a ${width} px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    for (const path of ['/', '/login', '/signup', '/privacy', '/nothing-here', `/m/${DEMO_SLUG}?table=T01`, '/m/not-a-restaurant']) {
      await page.goto(path);
      await expect(page.getByRole('heading').first()).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
    await page.goto('/login');
    await page.getByRole('button', { name: 'Open the demo dashboard' }).click();
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    for (const path of ['', '/menu', '/menu?add=1', '/categories', '/combos', '/qr', '/analytics', '/settings']) {
      await page.goto(`/dashboard${path}`);
      await expect(page.getByRole('heading').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expectNoSidewaysScroll(page);
    }
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'See the Menuza team’s view' }).click();
    for (const name of ['Restaurants', 'New accounts']) {
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(page.getByText(banner).first()).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
  });
}

test('a customer can order with the keyboard only', async ({ page }) => {
  await blockWhatsApp(page);
  await page.goto(`/m/${DEMO_SLUG}?table=T01`);
  const add = page.getByRole('button', { name: 'Add Masala Dosa' });
  await add.focus();
  await page.keyboard.press('Enter');
  const more = page.getByRole('button', { name: 'One more Masala Dosa' });
  await expect(more).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /View order/ }).focus();
  await page.keyboard.press('Enter');
  const order = page.getByRole('dialog', { name: 'Your order' });
  await expect(order).toBeVisible();
  expect((await whatsAppRequest(order.getByRole('link', { name: 'Send on WhatsApp' }))).text).toContain('Masala Dosa x 2');
  await page.keyboard.press('Escape');
  await expect(order).toBeHidden();
  await expect(page.getByRole('button', { name: /View order/ })).toBeFocused();
});

test('the menu book shows the same dishes and order, with or without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/m/${DEMO_SLUG}`);
  await page.getByRole('button', { name: 'Add Masala Dosa' }).click();
  await page.getByRole('button', { name: 'Book', exact: true }).click();
  await page.getByRole('button', { name: 'Open the menu' }).click();
  await expect(page.getByRole('heading', { name: 'Combos' })).toBeVisible();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('group', { name: '1 Masala Dosa in your order' })).toBeVisible();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('heading', { name: 'Starters' })).toBeVisible();
  const seconds = await page.locator('.pm-leaf').first().evaluate((leaf) => parseFloat(getComputedStyle(leaf).transitionDuration));
  expect(seconds).toBeLessThan(0.02);
});
