import { test, expect } from '@playwright/test';
import { freshSession, signIn, trackConsoleErrors } from './helpers.js';

test('shopper can browse, check out and pay', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await freshSession(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('considered');

  await page.getByRole('link', { name: 'Nike Slim Pant' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nike Slim Pant' })).toBeVisible();
  await page.getByRole('button', { name: 'Add to bag' }).click();

  await expect(page.getByRole('heading', { name: 'Your bag' })).toBeVisible();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(page.locator('.qty output')).toHaveText('2');
  await page.getByRole('button', { name: /Check out/ }).click();

  await signIn(page, 'user@example.com');
  await expect(page.getByRole('heading', { name: 'Where should we send it?' })).toBeVisible();
  await page.getByLabel('Full name').fill('Test Shopper');
  await page.getByLabel('Street address').fill('12 Loom Street');
  await page.getByLabel('City').fill('Chennai');
  await page.getByLabel('Postal code').fill('600001');
  await page.getByLabel('Country').fill('India');
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await page.getByRole('button', { name: 'Review order' }).click();

  // 2 x $25 = $50, + $10 shipping + $7.50 tax
  await expect(page.locator('.summary .total').last()).toHaveText('$67.50');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByRole('heading', { name: 'Almost there' })).toBeVisible();
  await expect(page.locator('.summary .total').last()).toHaveText('$67.50');
  await page.getByRole('button', { name: /Pay \$67\.50 \(demo\)/ }).click();
  await expect(page.getByRole('heading', { name: 'Thanks for your order' })).toBeVisible();
  await expect(page.getByText('demo payment (no money moved)')).toBeVisible();

  await page.goto('orderhistory');
  await expect(page.getByRole('cell', { name: '$67.50' }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('search filters narrow the results', async ({ page }) => {
  await freshSession(page);
  await page.goto('search?category=Shirts');
  await expect(page.getByText('2 results')).toBeVisible();
  await page.getByRole('link', { name: '$1 to $50' }).click();
  await expect(page.getByText('No products match')).toBeVisible();
});

test('admin sees the dashboard and can mark an order delivered', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await freshSession(page);
  await page.goto('signin?redirect=/admin/dashboard');
  await signIn(page, 'admin@example.com');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Daily sales/ })).toBeVisible();

  await page.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Orders' }).click();
  const pendingRow = page.getByRole('row').filter({ hasText: 'Pending' }).first();
  await pendingRow.getByRole('button', { name: 'Details' }).click();
  await page.getByRole('button', { name: 'Mark as delivered' }).click();
  await expect(page.getByText(/Delivered on/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('non-admins are kept out of admin pages', async ({ page }) => {
  await freshSession(page);
  await page.goto('signin');
  await signIn(page, 'user@example.com');
  await expect(page.getByRole('button', { name: /Demo/ })).toBeVisible();
  await page.goto('admin/dashboard');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('considered');
});
