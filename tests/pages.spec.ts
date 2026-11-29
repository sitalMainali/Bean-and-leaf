import { test, expect } from '@playwright/test';

const PAGES = [
  { path: '/', h1: /Good coffee/ },
  { path: '/menu', h1: /The menu/ },
  { path: '/menu/print', h1: null },
  { path: '/visit', h1: /Bloomfield St/ },
  { path: '/catering', h1: /Catering/ },
  { path: '/our-story', h1: /New owner/ },
  { path: '/rewards', h1: /free coffee|coffee’s on us/i },
  { path: '/rewards/confirmed', h1: /You’re in/ },
  { path: '/contact', h1: /Say hello/ },
  { path: '/privacy', h1: /Privacy policy/ },
  { path: '/thanks/catering', h1: /enquiry is in/ },
];

for (const p of PAGES) {
  test(`renders ${p.path} without console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    if (p.h1) await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1);
    await expect(page).toHaveTitle(/Bean & Leaf/);
    // Every image has alt text (empty alt only for decorative images).
    const missingAlt = await page.locator('img:not([alt])').count();
    expect(missingAlt).toBe(0);
    // No horizontal scrolling on any viewport.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('titles and descriptions are unique per page', async ({ page }) => {
  const seen = new Map<string, string>();
  for (const p of PAGES.filter((x) => !x.path.startsWith('/thanks') && !x.path.includes('confirmed') && x.path !== '/menu/print')) {
    await page.goto(p.path);
    const title = await page.title();
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(seen.has(title), `duplicate title on ${p.path}`).toBeFalsy();
    seen.set(title, p.path);
    expect(desc?.length ?? 0).toBeGreaterThan(50);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:\/\//);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/.+\.png$/);
  }
});

test('home page has CafeOrCoffeeShop JSON-LD with hours from the CMS', async ({ page }) => {
  await page.goto('/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const cafe = blocks.map((b) => JSON.parse(b)).find((j) => j['@type'] === 'CafeOrCoffeeShop');
  expect(cafe).toBeTruthy();
  expect(cafe.telephone).toBe('+61738210006');
  expect(cafe.address.streetAddress).toContain('115 Bloomfield St');
  expect(cafe.acceptsReservations).toBe(false);
  expect(cafe.menu).toMatch(/\/menu$/);
  expect(cafe.geo).toBeTruthy();
  const weekday = cafe.openingHoursSpecification.find((s: { dayOfWeek?: string[] }) => s.dayOfWeek?.includes('https://schema.org/Monday'));
  expect(weekday).toMatchObject({ opens: '06:00', closes: '14:00' });
});

test('unknown pages return the 404 page', async ({ page }) => {
  const res = await page.goto('/definitely-not-a-page');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Spilt the beans/);
});

test('no mention of Redland Bay anywhere', async ({ page }) => {
  for (const path of ['/', '/visit', '/our-story', '/contact', '/catering', '/menu']) {
    await page.goto(path);
    await expect(page.locator('body')).not.toContainText(/Redland Bay/i);
  }
});
