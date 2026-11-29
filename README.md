# The Bean & Leaf Cafe — website

Production website for **The Bean & Leaf Cafe**, Shop 1, 115 Bloomfield St, Cleveland QLD 4163.
It replaces the old Wix site at thebeanandleaf.com.au.

- **Astro 7** (static pages) + **TypeScript** + **Tailwind CSS 4**
- **Keystatic** CMS at `/keystatic`, so the owner can edit the menu, hours, specials, photos and copy
- **Vercel** hosting (`@astrojs/vercel`). Only the form API routes and the CMS run server-side.
- Forms: Astro API routes → **Resend** email, **Cloudflare Turnstile** + honeypot spam protection
- Rewards list: **Brevo** double opt-in (Spam Act 2003 compliant)
- Analytics: **Plausible or GA4**, switched by one environment variable

For the owner: see **[OWNER-GUIDE.md](OWNER-GUIDE.md)**. Outstanding content: **[CONTENT-TODO.md](CONTENT-TODO.md)**.

---

## 1. Local setup

Requirements: Node 22+ and npm.

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

- Site: http://127.0.0.1:4321
- CMS: http://127.0.0.1:4321/keystatic. In local mode, edits are written straight to files in `src/content/`.

Astro 7 allows one dev server per project. `npx astro dev status` and `npx astro dev stop` manage it.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-checks (`astro check`, must be 0 errors) then builds to `.vercel/output` |
| `npm run check` | Type-check only |
| `npm test` | Playwright smoke tests (starts its own dev server with services mocked) |

## 2. Project structure

```
keystatic.config.ts        CMS schema: every field the owner can edit
src/content/               CMS content (JSON + Markdoc), committed to git
  settings/ hours/ announcement/ home/ catering/ rewards/ visit/ story/ menu-settings/ seasonal/
  menu/*.json              one file per menu item
  specials/ reviews/ gallery/
src/assets/images/         CMS-managed photos (optimised to AVIF/WebP at build)
src/lib/
  content.ts               build-time CMS reader + image resolver
  hours.ts                 opening-hours + "Open now" logic (Brisbane time, shared by server & browser)
  validation.ts            form validation shared by browser and API routes
  schema.ts                JSON-LD (CafeOrCoffeeShop, generated from CMS hours/settings)
  server/                  Resend, Brevo, Turnstile, response helpers (API routes only)
src/pages/                 routes; api/*.ts are the only on-demand endpoints
src/pages/og/[slug].png.ts generated Open Graph images (satori)
src/scripts/forms.ts       progressive enhancement for all forms
tests/                     Playwright tests
vercel.json                301 redirects from old Wix URLs + security headers
```

### How the forms work (and degrade without JavaScript)
Every form is a normal `<form method="post" action="/api/...">`.
- **With JS:** instant, accessible validation (error summary + inline messages, `aria-invalid`), a `fetch` submit, an in-page success message, and an analytics event.
- **Without JS:** the browser posts natively. On success the server redirects (303) to `/thanks/<form>`. On error it returns a plain, readable HTML page listing the problems and linking back.
- **Spam:** a hidden honeypot field plus Cloudflare Turnstile. Turnstile's script loads only when the form scrolls into view, to keep pages fast. Turnstile needs JS, so when it is enabled, people with JS off get a message pointing them to the phone number.

### "Open now" badge
`src/lib/hours.ts` works out the status in **Australia/Brisbane** time in the visitor's browser and refreshes it every minute. A static page can't know the time at build. It handles public-holiday exceptions from the CMS. Without JS the badge shows the weekly hours instead.

## 3. Environment variables

Every variable is listed with comments in [`.env.example`](.env.example) and typed in `astro.config.mjs` (`env.schema`). **Never commit `.env`.**

| Variable | Needed for | Notes |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | canonical URLs, sitemap, OG, Brevo redirect | `https://www.thebeanandleaf.com.au` |
| `PUBLIC_ANALYTICS_PROVIDER` | analytics | `none`, `plausible` or `ga4` |
| `PUBLIC_ANALYTICS_ID` | analytics | Plausible domain or GA4 `G-…` ID |
| `RESEND_API_KEY` | catering + contact email | resend.com → API Keys |
| `EMAIL_FROM` | sender address | must be on a domain verified in Resend |
| `EMAIL_TO` | owner's inbox | where enquiries go |
| `PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | spam protection | Cloudflare dashboard → Turnstile → add site |
| `BREVO_API_KEY` | rewards list | Brevo → SMTP & API → API keys |
| `BREVO_LIST_ID` | rewards list | numeric ID of the list |
| `BREVO_DOI_TEMPLATE_ID` | rewards list | numeric ID of the double opt-in template |
| `MOCK_SERVICES` | tests | `true` = don't call Resend/Brevo; return payloads instead |
| `PUBLIC_KEYSTATIC_STORAGE` | CMS | `local` (dev) or `github` (production) |
| `PUBLIC_KEYSTATIC_REPO` | CMS | `sitalMainali/Bean-and-leaf` |
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` | CMS in production | generated by the Keystatic GitHub App setup (below) |

### Setting up the services

**Resend (form emails).** Create an account, then add and verify the domain `thebeanandleaf.com.au`. Resend gives you DNS records (SPF/DKIM on a `send.` subdomain) to add wherever the domain's DNS lives. Create an API key and set `EMAIL_FROM="The Bean & Leaf <hello@thebeanandleaf.com.au>"`. The free tier is 3,000 emails/month.

**Cloudflare Turnstile.** In the Cloudflare dashboard go to Turnstile → Add widget, add the domain(s) (including your `*.vercel.app` preview domain if you want it on previews), and choose the **Managed** mode. Copy the site key and secret key. It's free.

**Brevo (rewards list, double opt-in).**
1. Contacts → Lists → create "Bean & Leaf Rewards", and note its **ID**.
2. Campaigns → Templates → new template, choose **Double opt-in confirmation**. Put the confirm button on `{{ doubleoptin }}`. Include the business name and address. Note its **ID**.
3. Authenticate the sender domain (Senders, domains & dedicated IPs). Create an API key.
4. Create a separate **welcome / free-coffee voucher** email as an automation triggered by "contact added to list", so the voucher only goes out after confirmation.
5. The mobile number is stored in Brevo's built-in `SMS` attribute, only when the person ticked the separate SMS box. Brevo adds an unsubscribe link to every email campaign, and STOP handling to SMS.
6. ⚠️ **Collecting** mobile numbers is free, but **sending SMS in Brevo costs money** (prepaid credits). Don't send SMS campaigns until you've decided that's worth paying for.

**Analytics.** Set `PUBLIC_ANALYTICS_PROVIDER=ga4` with a GA4 measurement ID (free), or `plausible` with your domain (a paid service, but cookie-free). Tracked events: `Get directions`, `Call`, `View menu`, `Catering enquiry sent`, `Joined rewards`, `Contact message sent`, `Menu filter`. To track any other click, add `data-track="Event name"` to a link or button.

## 4. Deploying to Vercel

> ⚠️ **Vercel plan:** Vercel's free *Hobby* plan is for personal, non-commercial use only. A business website needs **Vercel Pro** (paid, per member/month). Confirm this before launch. If you'd rather not pay, the site can move to a host whose free tier allows commercial use (e.g. Netlify or Cloudflare Pages) by swapping the adapter. Ask the developer.

1. Push this repo to GitHub (it already lives at `sitalMainali/Bean-and-leaf`).
2. In Vercel: **Add New → Project → Import** the repo. The framework preset is detected as **Astro**. Keep the default build command (`npm run build`) and output.
3. Under **Settings → Environment Variables**, add everything from `.env.example` for **Production** (and Preview if you want working forms on previews). Set `PUBLIC_KEYSTATIC_STORAGE=github`.
4. Deploy. Every push to `main`, including every CMS save, triggers a new production build (about 1 minute).

### Keystatic in production (GitHub mode)
In production, owner edits are saved as commits to this GitHub repo, and Vercel redeploys automatically.

1. Locally, set `PUBLIC_KEYSTATIC_STORAGE=github` in `.env`, run `npm run dev`, and open http://127.0.0.1:4321/keystatic.
2. Follow the prompt to **create a GitHub App**. Keystatic writes `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` and `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` into your `.env`.
3. In the GitHub App settings, add the production callback URL: `https://www.thebeanandleaf.com.au/api/keystatic/github/oauth/callback`. Install the app on the `Bean-and-leaf` repo.
4. Copy those four variables into Vercel's environment variables and redeploy.
5. The owner needs a (free) GitHub account with **write access** to the repo (Settings → Collaborators).

## 5. Moving the domain from Wix to Vercel

**Before you start:** in Wix (Domains → *thebeanandleaf.com.au* → Manage DNS Records), **write down or screenshot every existing record**, especially:
- **MX** records (email delivery, e.g. Google Workspace / Microsoft 365)
- **TXT** records: SPF (`v=spf1 …`), DKIM, DMARC (`_dmarc`), and any Google/Microsoft verification
- any **CNAME** used by email or other services (e.g. `autodiscover`)

If the domain stays at Wix (simplest):
1. In Vercel: Project → **Settings → Domains** → add `thebeanandleaf.com.au` and `www.thebeanandleaf.com.au`. Make `www` the primary and redirect the bare domain to it, or the other way round. Pick one and keep `PUBLIC_SITE_URL` the same.
2. Vercel shows the exact records to use. Usually:
   - `A` record, host `@` → `76.76.21.21`
   - `CNAME` record, host `www` → `cname.vercel-dns.com`
3. In Wix DNS, **edit only** the existing `A` (@) and `CNAME`/`www` records to those values. **Do not touch MX, SPF/DKIM/DMARC TXT, or other email records.**
4. Add the Resend DNS records (from step 3 of "Setting up the services") at the same time.
5. Wait for DNS (minutes to a few hours). Vercel issues the HTTPS certificate automatically.
6. Cancel the Wix *site* plan only after the new site is live. Keep the *domain* registration (or transfer it to another registrar later, copying all records first).

Option B is to transfer the domain away from Wix (to a registrar or to Vercel). Recreate **all** the email records at the new DNS provider *before* switching nameservers.

**Old URLs:** the old Wix paths `/menus`, `/about`, `/contact-us`, `/reviews` and `/images` return **301** redirects to the new pages (`vercel.json`), so Google rankings and old links carry over. After launch, submit `https://www.thebeanandleaf.com.au/sitemap-index.xml` in Google Search Console, and update the website link on the Google Business Profile.

## 6. Testing

```bash
npm test
```

Playwright starts `astro dev` on port 4322 with `MOCK_SERVICES=true` (no real emails or Brevo calls). The API routes return the payloads they *would* have sent, and the tests assert on them. The suite covers:
- every page renders (200, an h1, no console errors, no images without alt, no horizontal scroll), with unique titles/descriptions, canonical and OG tags, JSON-LD, and the 404 page
- the menu filter (vegan, GF including GFO, no-nuts, clear, shareable `?diet=` links, and the no-JS fallback) and the print view
- "Open now" logic at fixed Brisbane times, as pure-function tests **and** in the browser with a mocked clock, including public-holiday exceptions
- the catering form: validation, a valid post (owner email + auto-reply with Resend mocked), server-side validation, the honeypot, and no-JS submit → `/thanks/catering`
- the rewards form: consent not pre-ticked and required (client and server), the double opt-in payload, and SMS sent only with SMS consent
- the contact form, the Wix redirects in `vercel.json`, `.env.example` completeness, no tracked `.env`, and `robots.txt`

### Lighthouse (mobile, production build, Lighthouse 13.6)

| Page | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| Home | 95 | 100 | 100 | 100 |
| Menu | 100 | 100 | 100 | 100 |
| Visit | 100 | 100 | 100 | 100 |
| Catering | 100 | 100 | 100 | 100 |
| Our Story | 100 | 100 | 100 | 100 |
| Rewards | 100 | 100 | 100 | 100 |
| Contact | 100 | 100 | 100 | 100 |
| Privacy | 100 | 100 | 100 | 100 |

These were measured against the static output served locally. Re-run after real photos are added, since large photos are the most likely thing to lower Performance.

## 7. Accessibility notes
- WCAG 2.2 AA contrast for every text/background pair (ratios are documented at the top of `src/styles/global.css`)
- 18px body text with 1.6 line height, a highly legible body font (Atkinson Hyperlegible Next), and 48px touch targets
- skip link, visible focus rings, `aria-current` navigation, and a mobile menu built on native `<details>` that works without JS
- all motion is disabled under `prefers-reduced-motion`; scroll reveals never hide content when JS is off
- the CMS requires alt-text fields for every photo
