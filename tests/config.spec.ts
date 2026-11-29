import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

test('vercel.json has 301 redirects for every old Wix path', () => {
  const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: { source: string; destination: string; permanent: boolean }[] };
  const expected: Record<string, string> = {
    '/menus': '/menu',
    '/about': '/our-story',
    '/contact-us': '/contact',
    '/reviews': '/',
    '/images': '/',
  };
  for (const [from, to] of Object.entries(expected)) {
    const r = cfg.redirects.find((x) => x.source === from);
    expect(r, `missing redirect for ${from}`).toBeTruthy();
    expect(r!.destination).toBe(to);
    expect(r!.permanent).toBe(true);
  }
});

test('.env.example lists every variable declared in astro.config.mjs', () => {
  const config = readFileSync('astro.config.mjs', 'utf8');
  const declared = [...config.matchAll(/^\s+([A-Z][A-Z0-9_]+): envField\./gm)].map((m) => m[1]);
  expect(declared.length).toBeGreaterThan(5);
  const example = readFileSync('.env.example', 'utf8');
  for (const name of declared) expect(example, `${name} missing from .env.example`).toMatch(new RegExp(`^#?\\s*${name}=`, 'm'));
});

test('no .env files are tracked by git', () => {
  const tracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n');
  expect(tracked.filter((f) => /(^|\/)\.env($|\.)/.test(f) && !f.endsWith('.env.example'))).toEqual([]);
});

test('robots.txt points to the sitemap and hides the admin', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toContain('Sitemap: ');
  expect(body).toContain('Disallow: /keystatic');
});
