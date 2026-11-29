// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';

const SITE = process.env.PUBLIC_SITE_URL || 'https://www.thebeanandleaf.com.au';

export default defineConfig({
  site: SITE,
  // Static by default: every page is prerendered at build time.
  // Only /api/* form handlers and the /keystatic admin run on demand.
  output: 'static',
  adapter: vercel({ imageService: false }),
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  integrations: [
    react(),
    markdoc(),
    keystatic(),
    sitemap({
      filter: (page) =>
        !page.includes('/keystatic') && !page.includes('/menu/print') && !page.includes('/thanks') && !page.includes('/rewards/confirmed'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // The /keystatic admin UI is one large (lazy, admin-only) bundle; it never loads on public pages.
    build: { chunkSizeWarningLimit: 6000 },
  },
  image: {
    layout: 'constrained',
    responsiveStyles: true,
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Bricolage Grotesque',
      cssVariable: '--ff-display',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['./node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2'],
            weight: '200 800',
            style: 'normal',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--ff-body',
      fallbacks: ['Arial', 'sans-serif'],
      // Body text never swaps after first paint (no layout shift); the file is preloaded so it is
      // used on almost every visit, and the metric-matched Arial fallback covers slow connections.
      display: 'optional',
      options: {
        variants: [
          {
            src: ['./node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2'],
            weight: '200 800',
            style: 'normal',
          },
          {
            src: ['./node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-italic.woff2'],
            weight: '200 800',
            style: 'italic',
          },
        ],
      },
    },
  ],
  env: {
    schema: {
      PUBLIC_SITE_URL: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_ANALYTICS_PROVIDER: envField.enum({ context: 'client', access: 'public', values: ['none', 'plausible', 'ga4'], default: 'none' }),
      PUBLIC_ANALYTICS_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      EMAIL_FROM: envField.string({ context: 'server', access: 'secret', optional: true }),
      EMAIL_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      BREVO_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      BREVO_LIST_ID: envField.number({ context: 'server', access: 'secret', optional: true }),
      BREVO_DOI_TEMPLATE_ID: envField.number({ context: 'server', access: 'secret', optional: true }),
      MOCK_SERVICES: envField.boolean({ context: 'server', access: 'secret', default: false }),
      KEYSTATIC_GITHUB_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      KEYSTATIC_GITHUB_CLIENT_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      KEYSTATIC_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      PUBLIC_KEYSTATIC_GITHUB_APP_SLUG: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_KEYSTATIC_STORAGE: envField.enum({ context: 'client', access: 'public', values: ['local', 'github'], default: 'local' }),
      PUBLIC_KEYSTATIC_REPO: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
});
