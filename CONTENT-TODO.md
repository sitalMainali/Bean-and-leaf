# Content to-do

Everything below is a placeholder or an assumption that needs the owner's real content or confirmation before (or soon after) launch.
Most items are edited in the CMS at `/keystatic` (see OWNER-GUIDE.md).

## 🚨 Before launch
- [ ] **Reviews:** replace the 3 `[PLACEHOLDER]` reviews with real Google reviews (Reviews → each item). Delete any you don't replace. Never publish invented reviews.
- [ ] **Our Story:** add the owner's name, rewrite the `[PLACEHOLDER]` paragraph and the pull quote in the owner's own words (Our Story page).
- [ ] **Catering details:** set the real **minimum order**, **lead time**, **pick-up/delivery** info and **price guides** for morning teas, platters and events (Catering page). Confirm "we reply within one business day" is realistic.
- [ ] **Rewards terms:** review the `[OWNER TO REVIEW]` small print, e.g. which drinks count as "a coffee" and how long the voucher is valid (Rewards / join offer).
- [ ] **Brevo welcome email:** create the free-coffee voucher email that is sent after someone confirms (see README → Brevo).
- [ ] **Privacy policy:** read through the `[OWNER TO REVIEW]` template at `/privacy` (in code: `src/pages/privacy.astro`). Ideally have it checked.
- [ ] **Public email address & ABN:** add in Business details. They appear in the footer, emails and privacy policy. The ABN is recommended for Spam Act sender identification.
- [ ] **Facebook link:** replace the placeholder `https://www.facebook.com/` with the real page URL (Business details).
- [ ] **Google links:** add the real Google Maps place link and Google reviews link (Business details). They currently search by name and address.
- [ ] **Map coordinates:** check the latitude/longitude (−27.5266, 153.2649) against the shop's Google Maps pin (Business details). They were approximated and feed Google's structured data.

## 📸 Photos needed
Real photos only: no stock and no AI-generated food. Each spot on the site shows a labelled placeholder until a photo is added.

> Note: the current hero / latte-art photo (`cofffee.svg` from `assets-input`) and the breakfast plate (`food.jpg`) were supplied as **temporary** images. The latte-art photo looks like a stock image. Replace it with the cafe's own coffee as soon as possible. `food.jpg` is only 400×400px, so it's used in the photo grid but is too small for large spots.

- [ ] **Hero (Home):** signature breakfast + coffee on an alfresco table, morning light (portrait or landscape, high-res)
- [ ] **Coffee section (Home):** barista pulling a Wolff espresso shot, close-up, side light
- [ ] **Dogs (Home):** happy dog at an alfresco table with a water bowl
- [ ] **Sunday markets (Home):** the Cleveland Markets across the road on a Sunday morning, taken from the cafe
- [ ] **Signature dishes (Menu items → Photo):** Big Bean and Leaf Breaky, Labneh Stack, Go Green, Vegan Stack, Eggs Benedict, Corn Fritter Stack (overhead, natural light)
- [ ] **Photo grid:** at least 6 square-friendly shots, e.g. iced latte in hand, latte art pour, dog under a table, corn fritters, cake cabinet, friends sharing breakfast
- [ ] **Catering:** a platter on a boardroom table, plus one photo each for morning teas, platters, coffee runs and events
- [ ] **Visit:** shopfront and alfresco tables on Bloomfield St, wide, morning light
- [ ] **Our Story:** the owner in the kitchen or behind the counter
- [ ] **Seasonal highlight:** an iced drink (optional)
- [ ] **Logo:** a vector logo (SVG or PDF) if one exists. The current mark is cut out from the supplied PNG and the wordmark is set in the site font.
- [ ] Optional **hero video:** a 5–10 second muted loop, MP4 under 4MB (Home page → Hero video)

## 🍳 Menu
- [ ] **Cakes & Sweets:** replace the 3 `[PLACEHOLDER]` items (cake of the day, GF slice, vegan sweet) with the real cabinet range and prices. Nothing was on the June 2025 menu for this category.
- [ ] **Tea:** replace the `[PLACEHOLDER]` pot of tea and matcha latte with your real tea list and prices
- [ ] **Summer iced special:** replace `[PLACEHOLDER] Summer Iced Special` with the real new iced drink(s). This matters for attracting the 18–35 crowd.
- [ ] **Check all prices** against the current menu. They were transcribed from `BL JUNE 2025.pdf`.
- [ ] **Dietary tags:** confirm every V / VG / GF / DF / N tag. Only GF/GFO/DF came from the printed menu; vegetarian/vegan/nut tags were inferred from ingredients. Check in particular:
  - Vegan Stack: is the Turkish toast vegan?
  - Muesli Bowl, Beet & Carrot Salad, Haloumi & Pumpkin Salad: tagged *contains nuts*
  - Iced Long Black: tagged VG/DF/GF
  - Toast spreads include peanut butter and Nutella: should Toast carry a nuts tag?
- [ ] **Cold drip vs cold press:** the printed menu says **Cold Press**; the brief said **cold drip**. Confirm the right name (Menu item *Cold Press*, plus the home page coffee text).
- [ ] **Wolff Coffee Roasters:** confirm it is still the roaster. It's mentioned on the home page, footer and menu.
- [ ] Confirm whether **chai** belongs under Coffee or Tea.
- [ ] Optional: upload the printable PDF menu (Menu notes). Note that `/menu/print` already generates one from the CMS.

## 📍 Visit page
- [ ] **Parking:** confirm the parking tips (currently `[PLACEHOLDER — owner to confirm]`)
- [ ] **Accessibility:** confirm step-free entry, accessible toilet and large-print menu (currently a placeholder)
- [ ] **Kids:** confirm high chairs / pram space
- [ ] **Dog policy:** confirm dogs are outdoor-only (assistance dogs inside), and that water bowls are put out

## ⚙️ Accounts & setup (developer + owner)
- [ ] Resend account, domain verified, `EMAIL_FROM` / `EMAIL_TO` set
- [ ] Cloudflare Turnstile keys
- [ ] Brevo list, double opt-in template, API key
- [ ] Analytics choice: GA4 (free) or Plausible (paid)
- [ ] Vercel plan: Pro is required for commercial use (see README §4)
- [ ] Keystatic GitHub App + owner's GitHub account with write access
- [ ] Domain DNS moved from Wix, keeping email records (README §5)
- [ ] Google Search Console: verify and submit the sitemap; update the Google Business Profile website link
- [ ] Hours check: Mon–Fri 6am–2pm and Sat–Sun 6am–1pm come from the owner's notes. Add public-holiday exceptions (Christmas, New Year, ANZAC Day…).
