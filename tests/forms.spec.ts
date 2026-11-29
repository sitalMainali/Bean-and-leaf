import { test, expect, type Page } from '@playwright/test';

/** A date two weeks from now, as YYYY-MM-DD. */
const futureDate = () => new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

async function fillCatering(page: Page) {
  const form = page.locator('#catering-form');
  await form.getByLabel('Your name').fill('Alex Citizen');
  await form.getByLabel('Company or organisation').fill('Redland City Council');
  await form.getByLabel('Email').fill('alex@example.com');
  await form.getByLabel('Phone').fill('0412 345 678');
  await form.getByLabel('Date needed').fill(futureDate());
  await form.getByLabel('Number of people').fill('25');
  await form.getByLabel('Budget').selectOption('$300–$600');
  await form.getByLabel('Anything else?').fill('Morning tea for a team workshop, 2 vegan.');
  return form;
}

test.describe('catering enquiry', () => {
  test('shows accessible errors when submitted empty, and does not post', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => r.url().includes('/api/catering') && (posted = true));
    await page.goto('/catering');
    const form = page.locator('#catering-form');
    await form.getByRole('button', { name: 'Send enquiry' }).click();
    const summary = form.locator('[data-form-summary]');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Please tell us your name');
    await expect(form.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('[data-error-for="date"]')).toHaveText(/choose the date/);
    expect(posted).toBe(false);
  });

  test('rejects an invalid email and a past date', async ({ page }) => {
    await page.goto('/catering');
    const form = await fillCatering(page);
    await form.getByLabel('Email').fill('not-an-email');
    await form.getByLabel('Date needed').fill('2020-01-01');
    await form.getByRole('button', { name: 'Send enquiry' }).click();
    await expect(form.locator('[data-error-for="email"]')).toBeVisible();
    await expect(form.locator('[data-error-for="date"]')).toHaveText(/already passed/);
  });

  test('valid enquiry posts, emails the owner and auto-replies to the customer (Resend mocked)', async ({ page }) => {
    await page.goto('/catering');
    const form = await fillCatering(page);
    const responsePromise = page.waitForResponse((r) => r.url().endsWith('/api/catering') && r.request().method() === 'POST');
    await form.getByRole('button', { name: 'Send enquiry' }).click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.debug.owner.to).toBe('owner@example.com');
    expect(json.debug.owner.replyTo).toBe('alex@example.com');
    expect(json.debug.owner.subject).toContain('25 people');
    expect(json.debug.owner.html).toContain('Redland City Council');
    expect(json.debug.customer.to).toBe('alex@example.com');
    expect(json.debug.customer.text).toContain('115 Bloomfield St');
    await expect(form.locator('[data-success]')).toBeVisible();
    await expect(form.locator('[data-success]')).toContainText('your enquiry is in');
    const events = await page.evaluate(() => (window as unknown as { __baEvents?: string[] }).__baEvents ?? []);
    expect(events).toContain('Catering enquiry sent');
  });

  test('server validates too (direct POST with bad data → 422 with field errors)', async ({ request }) => {
    const res = await request.post('/api/catering', {
      headers: { Accept: 'application/json' },
      form: { name: 'A', email: 'nope', phone: '123', date: '', people: '0' },
    });
    expect(res.status()).toBe(422);
    const json = await res.json();
    expect(Object.keys(json.errors)).toEqual(expect.arrayContaining(['name', 'email', 'phone', 'date', 'people']));
  });

  test('honeypot submissions are silently dropped', async ({ request }) => {
    const res = await request.post('/api/catering', {
      headers: { Accept: 'application/json' },
      form: { website: 'http://spam.example', name: 'Bot' },
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).debug).toBeUndefined();
  });

  test('works without JavaScript: native POST then redirect to the thank-you page', async ({ browser }) => {
    // reducedMotion turns off CSS smooth scrolling, which otherwise makes Playwright's click wait for a moving target.
    const ctx = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/catering');
    await fillCatering(page);
    await page.locator('#catering-form').getByRole('button', { name: 'Send enquiry' }).click();
    await expect(page).toHaveURL(/\/thanks\/catering$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/enquiry is in/);
    await ctx.close();
  });

  test('without JavaScript, invalid data shows a readable error page', async ({ request }) => {
    const res = await request.post('/api/catering', { form: { name: '', email: 'x' }, maxRedirects: 0 });
    expect(res.status()).toBe(422);
    expect(res.headers()['content-type']).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('Please tell us your name');
    expect(html).toContain('Back to the form');
  });
});

test.describe('rewards sign-up', () => {
  test('consent box is not pre-ticked and is required', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => r.url().includes('/api/rewards') && (posted = true));
    await page.goto('/rewards');
    const form = page.locator('#rewards-page-form');
    const consent = form.getByRole('checkbox', { name: /Yes, email me/ });
    await expect(consent).not.toBeChecked();
    await expect(form.getByRole('checkbox', { name: /SMS too/ })).not.toBeChecked();
    await form.getByRole('textbox', { name: 'Email' }).fill('sam@example.com');
    await form.getByRole('button', { name: /Join/ }).click();
    await expect(form.locator('[data-error-for="consent"]')).toContainText('tick the box');
    expect(posted).toBe(false);
  });

  test('says what subscribers will receive and who is sending', async ({ page }) => {
    await page.goto('/rewards');
    const form = page.locator('#rewards-page-form');
    await expect(form).toContainText('free coffee');
    await expect(form).toContainText('Unsubscribe any time');
    await expect(form).toContainText('115 Bloomfield St');
  });

  test('with consent it starts Brevo double opt-in (mocked); SMS only sent with SMS consent', async ({ page }) => {
    await page.goto('/rewards');
    const form = page.locator('#rewards-page-form');
    await form.getByLabel('First name').fill('Sam');
    await form.getByRole('textbox', { name: 'Email' }).fill('sam@example.com');
    await form.getByLabel('Mobile').fill('0412 345 678');
    await form.getByRole('checkbox', { name: /Yes, email me/ }).check();
    const resP = page.waitForResponse((r) => r.url().endsWith('/api/rewards'));
    await form.getByRole('button', { name: /Join/ }).click();
    const json = await (await resP).json();
    expect(json.ok).toBe(true);
    expect(json.debug.brevo.email).toBe('sam@example.com');
    expect(json.debug.brevo.attributes.SMS).toBeUndefined();
    expect(json.debug.brevo.redirectionUrl).toMatch(/\/rewards\/confirmed$/);
    await expect(form.locator('[data-success]')).toContainText('check your inbox');
  });

  test('SMS consent sends the mobile in E.164 format', async ({ request }) => {
    const res = await request.post('/api/rewards', {
      headers: { Accept: 'application/json' },
      form: { email: 'sam@example.com', mobile: '0412 345 678', consent: 'on', smsConsent: 'on' },
    });
    const json = await res.json();
    expect(json.debug.brevo.attributes.SMS).toBe('+61412345678');
  });

  test('server rejects sign-ups without consent', async ({ request }) => {
    const res = await request.post('/api/rewards', { headers: { Accept: 'application/json' }, form: { email: 'sam@example.com' } });
    expect(res.status()).toBe(422);
    expect((await res.json()).errors.consent).toBeTruthy();
  });
});

test.describe('contact form', () => {
  test('valid message is sent to the owner', async ({ page }) => {
    await page.goto('/contact');
    const form = page.locator('#contact-form');
    await form.getByLabel('Your name').fill('Jo');
    await form.getByLabel('Email').fill('jo@example.com');
    await form.getByLabel('Message').fill('Do you have high chairs?');
    const resP = page.waitForResponse((r) => r.url().endsWith('/api/contact'));
    await form.getByRole('button', { name: 'Send message' }).click();
    const json = await (await resP).json();
    expect(json.debug.owner.replyTo).toBe('jo@example.com');
    await expect(form.locator('[data-success]')).toBeVisible();
  });
});
