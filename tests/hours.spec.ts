import { test, expect } from '@playwright/test';
import { getOpenStatus, describeStatus, type HoursData } from '../src/lib/hours';
import hoursJson from '../src/content/hours/index.json' with { type: 'json' };

const hours = hoursJson as unknown as HoursData;

/** Brisbane is UTC+10 all year (no daylight saving), so local times can be written with a fixed offset. */
const bne = (local: string) => new Date(`${local}+10:00`);

// 2026-12-01 is a Tuesday; 2026-12-05 Saturday; 2026-12-06 Sunday.
const CASES: { at: string; headline: string; detail: string }[] = [
  { at: '2026-12-01T05:30:00', headline: 'Closed now', detail: 'Opens 6am today' },
  { at: '2026-12-01T06:00:00', headline: 'Open now', detail: 'Closes at 2pm' },
  { at: '2026-12-01T13:59:00', headline: 'Open now', detail: 'Closes at 2pm' },
  { at: '2026-12-01T14:00:00', headline: 'Closed now', detail: 'Opens 6am tomorrow' },
  { at: '2026-12-01T23:30:00', headline: 'Closed now', detail: 'Opens 6am tomorrow' },
  { at: '2026-12-05T12:45:00', headline: 'Open now', detail: 'Closes at 1pm' },
  { at: '2026-12-05T13:15:00', headline: 'Closed now', detail: 'Opens 6am tomorrow' },
  { at: '2026-12-06T09:00:00', headline: 'Open now', detail: 'Closes at 1pm' },
];

test.describe('open-now logic (pure function)', () => {
  for (const c of CASES) {
    test(`${c.at} Brisbane → ${c.headline}, ${c.detail}`, () => {
      const d = describeStatus(getOpenStatus(hours, bne(c.at)));
      expect(d.headline).toBe(c.headline);
      expect(d.detail).toBe(c.detail);
    });
  }

  test('uses Brisbane time even when the server/browser is in another timezone (UTC instant)', () => {
    // 2026-12-01T22:00Z is 8am Wednesday in Brisbane.
    const d = describeStatus(getOpenStatus(hours, new Date('2026-12-01T22:00:00Z')));
    expect(d).toMatchObject({ headline: 'Open now', detail: 'Closes at 2pm' });
  });

  test('public holiday exception closes the cafe and points to the next open day', () => {
    const withXmas: HoursData = {
      ...hours,
      exceptions: [
        { date: '2026-12-25', label: 'Christmas Day', closed: true, open: '06:00', close: '12:00' },
        { date: '2026-12-26', label: 'Boxing Day', closed: true, open: '06:00', close: '12:00' },
      ],
    };
    const d = describeStatus(getOpenStatus(withXmas, bne('2026-12-24T15:00:00')));
    expect(d).toMatchObject({ headline: 'Closed now', detail: 'Opens 6am Sunday' });
  });

  test('special short hours on an exception date', () => {
    const special: HoursData = { ...hours, exceptions: [{ date: '2026-12-31', label: 'NYE', closed: false, open: '07:00', close: '11:00' }] };
    expect(describeStatus(getOpenStatus(special, bne('2026-12-31T06:30:00'))).detail).toBe('Opens 7am today');
    expect(describeStatus(getOpenStatus(special, bne('2026-12-31T10:00:00'))).detail).toBe('Closes at 11am');
  });
});

test.describe('open-now badge in the browser (mocked clock)', () => {
  const browserCases = [CASES[0]!, CASES[1]!, CASES[3]!, CASES[5]!];
  for (const c of browserCases) {
    test(`home badge at ${c.at}`, async ({ page }) => {
      await page.clock.setFixedTime(bne(c.at));
      await page.goto('/');
      const badge = page.locator('[data-open-status]').first();
      await expect(badge.locator('[data-headline]')).toHaveText(c.headline);
      await expect(badge.locator('[data-detail]')).toHaveText(c.detail);
    });
  }

  test('badge falls back to the hours summary without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('[data-open-status] [data-summary]').first()).toContainText('Mon–Fri 6am–2pm');
    await expect(page.locator('[data-open-status] [data-summary]').first()).toBeVisible();
    await ctx.close();
  });
});
