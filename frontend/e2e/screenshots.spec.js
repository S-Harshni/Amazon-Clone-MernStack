import { test, expect } from '@playwright/test';
import { freshSession, signIn, trackConsoleErrors } from './helpers.js';

// Captures README screenshots at three viewports. Run with SCREENSHOTS=1.
const OUT = '../docs/screenshots';
const viewports = { mobile: { width: 375, height: 812 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1280, height: 800 } };

test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to capture screenshots');

for (const [name, viewport] of Object.entries(viewports)) {
  test(`screenshots ${name}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize(viewport);
    await freshSession(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.product-title').first()).toBeVisible();
    await page.screenshot({ path: `${OUT}/home-${name}.png`, fullPage: name !== 'desktop' });
    if (name !== 'desktop') return expect(errors).toEqual([]);

    await page.screenshot({ path: `${OUT}/home-full.png`, fullPage: true });
    await page.goto('product/nike-slim-shirt');
    await expect(page.locator('.gallery-main img')).toBeVisible();
    await page.screenshot({ path: `${OUT}/product.png` });
    await page.goto('search?category=all');
    await expect(page.locator('.product-title').first()).toBeVisible();
    await page.screenshot({ path: `${OUT}/search.png` });
    await page.goto('product/nike-slim-pant');
    await page.getByRole('button', { name: 'Add to bag' }).click();
    await expect(page.getByRole('heading', { name: 'Your bag' })).toBeVisible();
    await page.screenshot({ path: `${OUT}/cart.png` });
    await page.goto('signin?redirect=/admin/dashboard');
    await signIn(page, 'admin@example.com');
    await expect(page.getByRole('img', { name: /Daily sales/ })).toBeVisible();
    await page.screenshot({ path: `${OUT}/admin-dashboard.png` });
    await page.goto('orderhistory');
    await page.goto('admin/orders');
    await expect(page.getByRole('table')).toBeVisible();
    await page.screenshot({ path: `${OUT}/admin-orders.png` });
    expect(errors).toEqual([]);
  });
}
