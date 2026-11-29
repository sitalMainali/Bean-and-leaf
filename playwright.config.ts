import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.TEST_PORT || 4322);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'off',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testMatch: /pages\.spec\.ts/ },
  ],
  webServer: {
    // Dev server with external services mocked (no email/Brevo calls; payloads are returned for assertions).
    command: `npx astro dev --port ${PORT} --host 127.0.0.1 --ignore-lock`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      MOCK_SERVICES: 'true',
      TURNSTILE_SECRET_KEY: '',
      PUBLIC_TURNSTILE_SITE_KEY: '',
      PUBLIC_ANALYTICS_PROVIDER: 'none',
      EMAIL_TO: 'owner@example.com',
    },
  },
});
