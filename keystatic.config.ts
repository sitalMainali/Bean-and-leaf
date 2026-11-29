import { config, collection, singleton, fields } from '@keystatic/core';
import { MENU_CATEGORIES, DIETARY_TAGS } from './src/lib/menu-constants';

/**
 * Keystatic CMS configuration.
 * Admin UI: /keystatic
 *
 * Storage:
 * - Local development: files are written straight to this repo on disk.
 * - Production (Vercel): set PUBLIC_KEYSTATIC_STORAGE=github and PUBLIC_KEYSTATIC_REPO=owner/repo.
 *   Each save becomes a git commit, and Vercel rebuilds the site automatically (about 1 minute).
 */
const storageKind = import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github' ? 'github' : 'local';
const repo = (import.meta.env.PUBLIC_KEYSTATIC_REPO || 'sitalMainali/Bean-and-leaf') as `${string}/${string}`;

/** Half-hour time options, 5:00am to 10:00pm, stored as 24h "HH:MM". */
const TIME_OPTIONS = (() => {
  const out: { label: string; value: string }[] = [];
  for (let m = 5 * 60; m <= 22 * 60; m += 30) {
    const h = Math.floor(m / 60);
    const mm = m % 60;
    const value = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const label = `${h12}${mm ? ':' + String(mm).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
    out.push({ label, value });
  }
  return out;
})();

const dayHours = (label: string, open: string, close: string) =>
  fields.object(
    {
      closed: fields.checkbox({ label: 'Closed all day', defaultValue: false }),
      open: fields.select({ label: 'Opens', options: TIME_OPTIONS, defaultValue: open }),
      close: fields.select({ label: 'Closes', options: TIME_OPTIONS, defaultValue: close }),
    },
    { label, layout: [4, 4, 4] },
  );

const imageField = (label: string, dir: string, description?: string) =>
  fields.image({
    label,
    description,
    directory: `src/assets/images/${dir}`,
    publicPath: `/src/assets/images/${dir}/`,
  });

const altField = (label = 'Photo description (alt text)') =>
  fields.text({
    label,
    description: 'Describe the photo for people using screen readers, e.g. "Eggs benedict with hollandaise on Turkish toast". Required if there is a photo.',
  });

export default config({
  storage: storageKind === 'github' ? { kind: 'github', repo } : { kind: 'local' },
  ui: {
    brand: { name: 'The Bean & Leaf' },
    navigation: {
      'Every day': ['hours', 'announcement', 'specials'],
      Menu: ['menu', 'menuSettings', 'seasonal'],
      'Website pages': ['home', 'catering', 'rewards', 'visit', 'story'],
      'Social proof': ['reviews', 'gallery'],
      Settings: ['settings'],
    },
  },
  singletons: {
    settings: singleton({
      label: 'Business details',
      path: 'src/content/settings/',
      format: { data: 'json' },
      schema: {
        name: fields.text({ label: 'Business name', defaultValue: 'The Bean & Leaf Cafe' }),
        tagline: fields.text({ label: 'Short tagline', defaultValue: 'Specialty coffee & all-day breakfast in Cleveland' }),
        phone: fields.text({ label: 'Phone (as displayed)', defaultValue: '(07) 3821 0006' }),
        phoneE164: fields.text({ label: 'Phone (international, for tap-to-call)', defaultValue: '+61738210006' }),
        email: fields.text({ label: 'Public email address' }),
        streetAddress: fields.text({ label: 'Street address', defaultValue: 'Shop 1, 115 Bloomfield St' }),
        suburb: fields.text({ label: 'Suburb', defaultValue: 'Cleveland' }),
        state: fields.text({ label: 'State', defaultValue: 'QLD' }),
        postcode: fields.text({ label: 'Postcode', defaultValue: '4163' }),
        latitude: fields.number({ label: 'Latitude', defaultValue: -27.5272 }),
        longitude: fields.number({ label: 'Longitude', defaultValue: 153.2647 }),
        googleMapsUrl: fields.url({ label: 'Google Maps link (for "Get directions")' }),
        googleReviewsUrl: fields.url({ label: 'Google reviews link' }),
        instagram: fields.text({ label: 'Instagram handle (without @)', defaultValue: 'beanandleafcafe' }),
        facebookUrl: fields.url({ label: 'Facebook page link' }),
        priceRange: fields.text({ label: 'Price range (for Google)', defaultValue: '$$' }),
        seats: fields.integer({ label: 'Number of seats', defaultValue: 80 }),
        abn: fields.text({ label: 'ABN (shown in footer and emails)' }),
      },
    }),

    hours: singleton({
      label: 'Opening hours',
      path: 'src/content/hours/',
      format: { data: 'json' },
      schema: {
        monday: dayHours('Monday', '06:00', '14:00'),
        tuesday: dayHours('Tuesday', '06:00', '14:00'),
        wednesday: dayHours('Wednesday', '06:00', '14:00'),
        thursday: dayHours('Thursday', '06:00', '14:00'),
        friday: dayHours('Friday', '06:00', '14:00'),
        saturday: dayHours('Saturday', '06:00', '13:00'),
        sunday: dayHours('Sunday', '06:00', '13:00'),
        exceptions: fields.array(
          fields.object({
            date: fields.date({ label: 'Date', validation: { isRequired: true } }),
            label: fields.text({ label: 'Reason (e.g. Christmas Day)' }),
            closed: fields.checkbox({ label: 'Closed all day', defaultValue: true }),
            open: fields.select({ label: 'Opens (if open)', options: TIME_OPTIONS, defaultValue: '06:00' }),
            close: fields.select({ label: 'Closes (if open)', options: TIME_OPTIONS, defaultValue: '12:00' }),
          }),
          {
            label: 'Public holidays & special hours',
            description: 'Add a date here when hours are different from normal (e.g. Christmas, ANZAC Day). Past dates are ignored automatically.',
            itemLabel: (p) => `${p.fields.date.value ?? 'No date'} – ${p.fields.label.value || (p.fields.closed.value ? 'Closed' : 'Special hours')}`,
          },
        ),
        note: fields.text({ label: 'Note under the hours table', defaultValue: 'A 15% surcharge applies on public holidays.' }),
      },
    }),

    announcement: singleton({
      label: 'Announcement bar',
      path: 'src/content/announcement/',
      format: { data: 'json' },
      schema: {
        enabled: fields.checkbox({ label: 'Show the announcement bar', defaultValue: false }),
        message: fields.text({ label: 'Message', description: 'Keep it short, e.g. "Closed Christmas Day — Merry Christmas!"' }),
        linkText: fields.text({ label: 'Link text (optional)' }),
        linkUrl: fields.text({ label: 'Link address (optional)', description: 'e.g. /menu or https://...' }),
        tone: fields.select({
          label: 'Style',
          options: [
            { label: 'Friendly (green)', value: 'info' },
            { label: 'Important (orange)', value: 'alert' },
          ],
          defaultValue: 'info',
        }),
        startDate: fields.date({ label: 'Start showing on (optional)' }),
        endDate: fields.date({ label: 'Stop showing after (optional)' }),
      },
    }),

    menuSettings: singleton({
      label: 'Menu notes',
      path: 'src/content/menu-settings/',
      format: { data: 'json' },
      schema: {
        intro: fields.text({ label: 'Intro line', multiline: true }),
        notes: fields.array(fields.text({ label: 'Note', multiline: true }), {
          label: 'Notes at the bottom of the menu',
          itemLabel: (p) => p.value.slice(0, 60),
        }),
        pdf: fields.file({
          label: 'Printable menu PDF (optional)',
          directory: 'public/menu',
          publicPath: '/menu/',
        }),
      },
    }),

    seasonal: singleton({
      label: 'Seasonal highlight',
      path: 'src/content/seasonal/',
      format: { data: 'json' },
      schema: {
        enabled: fields.checkbox({ label: 'Show the seasonal block', defaultValue: true }),
        eyebrow: fields.text({ label: 'Small label', defaultValue: 'Summer iced menu' }),
        title: fields.text({ label: 'Heading' }),
        blurb: fields.text({ label: 'Short description', multiline: true }),
        items: fields.array(fields.relationship({ label: 'Menu item', collection: 'menu' }), {
          label: 'Featured menu items',
          itemLabel: (p) => p.value ?? 'Choose an item',
        }),
        photo: imageField('Photo', 'seasonal'),
        photoAlt: altField(),
      },
    }),

    home: singleton({
      label: 'Home page',
      path: 'src/content/home/',
      format: { data: 'json' },
      schema: {
        heroEyebrow: fields.text({ label: 'Small text above the headline' }),
        heroHeadline: fields.text({ label: 'Big headline' }),
        promise: fields.text({ label: 'One-line promise', multiline: true }),
        heroImage: imageField('Hero photo', 'home'),
        heroImageAlt: altField(),
        heroVideo: fields.file({
          label: 'Hero video (optional, short, muted MP4 under 4MB)',
          directory: 'public/video',
          publicPath: '/video/',
        }),
        coffeeTitle: fields.text({ label: 'Coffee section heading' }),
        coffeeBody: fields.text({ label: 'Coffee section text', multiline: true }),
        coffeeImage: imageField('Coffee photo', 'home'),
        coffeeImageAlt: altField(),
        dogsTitle: fields.text({ label: 'Dogs section heading' }),
        dogsBody: fields.text({ label: 'Dogs section text', multiline: true }),
        dogsImage: imageField('Dog photo', 'home'),
        dogsImageAlt: altField(),
        marketsTitle: fields.text({ label: 'Sunday markets heading' }),
        marketsBody: fields.text({ label: 'Sunday markets text', multiline: true }),
        marketsImage: imageField('Markets photo', 'home'),
        marketsImageAlt: altField(),
      },
    }),

    catering: singleton({
      label: 'Catering page',
      path: 'src/content/catering/',
      format: { data: 'json' },
      schema: {
        headline: fields.text({ label: 'Headline' }),
        intro: fields.text({ label: 'Intro', multiline: true }),
        officePitchTitle: fields.text({ label: 'Office pitch heading' }),
        officePitch: fields.text({ label: 'Pitch to local offices & Council', multiline: true }),
        minimumOrder: fields.text({ label: 'Minimum order', description: 'e.g. "$150 or 10 people"' }),
        leadTime: fields.text({ label: 'Lead time', description: 'e.g. "48 hours’ notice"' }),
        deliveryInfo: fields.text({ label: 'Pick-up / delivery info', multiline: true }),
        offerings: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            description: fields.text({ label: 'Description', multiline: true }),
            priceGuide: fields.text({ label: 'Price guide (optional)' }),
            photo: imageField('Photo', 'catering'),
            photoAlt: altField(),
          }),
          { label: 'What we offer', itemLabel: (p) => p.fields.title.value },
        ),
        photo: imageField('Main catering photo', 'catering'),
        photoAlt: altField(),
      },
    }),

    rewards: singleton({
      label: 'Rewards / join offer',
      path: 'src/content/rewards/',
      format: { data: 'json' },
      schema: {
        headline: fields.text({ label: 'Offer headline', defaultValue: 'Join the list, get a free coffee' }),
        offer: fields.text({ label: 'Offer details', multiline: true }),
        whatYouGet: fields.array(fields.text({ label: 'Item' }), {
          label: 'What subscribers receive (shown next to the consent box)',
          itemLabel: (p) => p.value,
        }),
        terms: fields.text({ label: 'Terms (small print)', multiline: true }),
      },
    }),

    visit: singleton({
      label: 'Visit page',
      path: 'src/content/visit/',
      format: { data: 'json' },
      schema: {
        intro: fields.text({ label: 'Intro', multiline: true }),
        parking: fields.text({ label: 'Parking tips', multiline: true }),
        accessibility: fields.text({ label: 'Accessibility', multiline: true }),
        dogPolicy: fields.text({ label: 'Dog-friendly policy', multiline: true }),
        kids: fields.text({ label: 'Kids & families', multiline: true }),
        markets: fields.text({ label: 'Sunday markets', multiline: true }),
        photo: imageField('Shopfront photo', 'visit'),
        photoAlt: altField(),
      },
    }),

    story: singleton({
      label: 'Our Story page',
      path: 'src/content/story/',
      format: { contentField: 'body' },
      schema: {
        headline: fields.text({ label: 'Headline' }),
        lede: fields.text({ label: 'Opening line', multiline: true }),
        ownerName: fields.text({ label: 'Owner name' }),
        ownerPhoto: imageField('Owner photo', 'story'),
        ownerPhotoAlt: altField(),
        pullQuote: fields.text({ label: 'Pull quote', multiline: true }),
        body: fields.markdoc({ label: 'Story', extension: 'mdoc' }),
      },
    }),
  },

  collections: {
    menu: collection({
      label: 'Menu items',
      slugField: 'name',
      path: 'src/content/menu/*',
      format: { data: 'json' },
      columns: ['category', 'price'],
      schema: {
        name: fields.slug({ name: { label: 'Dish / drink name' } }),
        category: fields.select({
          label: 'Category',
          options: MENU_CATEGORIES.map((c) => ({ label: c.label, value: c.value })),
          defaultValue: 'breakfast',
        }),
        description: fields.text({ label: 'Description', multiline: true }),
        price: fields.number({
          label: 'Price ($)',
          description: 'Leave empty if the item has sizes/options below, or if the price is still to be confirmed.',
          step: 0.01,
        }),
        variants: fields.array(
          fields.object({
            label: fields.text({ label: 'Option / size', description: 'e.g. Cup, Mug, Small, Large, Kids' }),
            price: fields.number({ label: 'Price ($)', step: 0.01 }),
          }),
          { label: 'Sizes or options with their own price', itemLabel: (p) => `${p.fields.label.value} – $${p.fields.price.value ?? '?'}` },
        ),
        addOns: fields.array(
          fields.object({
            label: fields.text({ label: 'Add-on', description: 'e.g. Add a free-range poached egg' }),
            price: fields.number({ label: 'Extra price ($)', step: 0.01 }),
          }),
          { label: 'Add-ons', itemLabel: (p) => `${p.fields.label.value} +$${p.fields.price.value ?? '?'}` },
        ),
        tags: fields.multiselect({
          label: 'Dietary tags',
          options: DIETARY_TAGS.map((t) => ({ label: `${t.value} – ${t.label}`, value: t.value })),
        }),
        photo: imageField('Photo (optional)', 'menu'),
        photoAlt: altField(),
        signature: fields.checkbox({ label: 'Signature dish (shown on the home page)', defaultValue: false }),
        available: fields.checkbox({ label: 'Available (untick to hide without deleting)', defaultValue: true }),
        placeholder: fields.checkbox({
          label: 'Placeholder — needs real details',
          description: 'Untick once the name, description and price are real.',
          defaultValue: false,
        }),
        order: fields.integer({ label: 'Sort order (lower shows first)', defaultValue: 100 }),
      },
    }),

    specials: collection({
      label: 'Specials',
      slugField: 'title',
      path: 'src/content/specials/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Special' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        price: fields.number({ label: 'Price ($, optional)', step: 0.01 }),
        startDate: fields.date({ label: 'Show from (optional)' }),
        endDate: fields.date({ label: 'Show until (optional)' }),
        photo: imageField('Photo (optional)', 'specials'),
        photoAlt: altField(),
      },
    }),

    reviews: collection({
      label: 'Reviews',
      slugField: 'author',
      path: 'src/content/reviews/*',
      format: { data: 'json' },
      schema: {
        author: fields.slug({ name: { label: 'Reviewer name (as shown on Google)' } }),
        quote: fields.text({ label: 'Review text (paste from Google)', multiline: true }),
        rating: fields.integer({ label: 'Stars (1–5)', defaultValue: 5, validation: { min: 1, max: 5 } }),
        url: fields.url({ label: 'Link to the review on Google' }),
        date: fields.date({ label: 'Review date' }),
        placeholder: fields.checkbox({ label: 'Placeholder — replace with a real review', defaultValue: false }),
      },
    }),

    gallery: collection({
      label: 'Photo grid',
      slugField: 'title',
      path: 'src/content/gallery/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Photo name' } }),
        image: imageField('Photo', 'gallery'),
        alt: altField(),
        order: fields.integer({ label: 'Sort order', defaultValue: 100 }),
      },
    }),
  },
});
