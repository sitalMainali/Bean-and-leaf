import { test, expect } from '@playwright/test';

const visibleItems = (page: import('@playwright/test').Page) => page.locator('[data-menu-item]:visible');

test('menu shows all categories and real prices from the June 2025 menu', async ({ page }) => {
  await page.goto('/menu');
  for (const cat of ['Breakfast', 'Lunch', 'Cakes & Sweets', 'Coffee', 'Iced & Cold', 'Tea', 'Kids', 'Drinks']) {
    await expect(page.getByRole('heading', { level: 2, name: cat, exact: true })).toBeVisible();
  }
  const benedict = page.locator('[data-menu-item]', { hasText: 'Eggs Benedict' });
  await expect(benedict).toContainText('$21.90');
  await expect(benedict).toContainText('Smoked Salmon Benedict');
  await expect(page.locator('[data-menu-item]', { hasText: 'Big Bean and Leaf Breaky' })).toContainText('$30');
});

test('placeholder items are clearly marked', async ({ page }) => {
  await page.goto('/menu');
  const placeholders = page.locator('[data-menu-item]', { hasText: '[PLACEHOLDER]' });
  expect(await placeholders.count()).toBeGreaterThan(0);
  await expect(placeholders.first()).toContainText('Price TBC');
});

test('vegan filter shows only vegan items and can be cleared', async ({ page }) => {
  await page.goto('/menu');
  const total = await page.locator('[data-menu-item]').count();
  await page.locator('[data-menu-filters]').getByText('Vegan').click();
  const shown = visibleItems(page);
  const n = await shown.count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(total);
  for (const tags of await shown.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tags || ''))) {
    expect(tags.split(' ')).toContain('VG');
  }
  await expect(page.locator('[data-filter-status]')).toContainText(`Showing ${n} of ${total}`);
  await expect(page).toHaveURL(/diet=VG/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(visibleItems(page)).toHaveCount(total);
});

test('gluten-free filter includes GF-option dishes; combining with no-nuts excludes nut dishes', async ({ page }) => {
  await page.goto('/menu');
  await page.locator('[data-menu-filters]').getByText('Gluten free / GF option').click();
  const gfTags = await visibleItems(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tags || ''));
  expect(gfTags.every((t) => /\bGFO?\b/.test(t))).toBeTruthy();
  expect(gfTags.some((t) => t.split(' ').includes('GFO'))).toBeTruthy();
  await page.locator('[data-menu-filters]').getByText('No nuts').click();
  const tags = await visibleItems(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tags || ''));
  expect(tags.some((t) => t.split(' ').includes('N'))).toBeFalsy();
});

test('filters can be restored from a shared link', async ({ page }) => {
  await page.goto('/menu?diet=VG');
  await expect(page.getByRole('checkbox', { name: 'Vegan', exact: true })).toBeChecked();
  for (const tags of await visibleItems(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tags || ''))) {
    expect(tags).toContain('VG');
  }
});

test('without JavaScript the whole menu shows and the filter UI is hidden', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/menu');
  await expect(page.locator('[data-menu-filters]')).toBeHidden();
  const all = await page.locator('[data-menu-item]').count();
  await expect(visibleItems(page)).toHaveCount(all);
  await ctx.close();
});

test('print view lists the menu without site chrome', async ({ page }) => {
  await page.goto('/menu/print');
  await expect(page.locator('header[role="banner"]')).toHaveCount(0);
  await expect(page.getByText('Big Bean and Leaf Breaky')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});
