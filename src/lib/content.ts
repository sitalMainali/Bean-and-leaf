/**
 * Build-time content access. Everything here reads the Keystatic files in src/content.
 * Only used from prerendered pages (never from on-demand API routes).
 */
import { createReader } from '@keystatic/core/reader';
import type { ImageMetadata } from 'astro';
import keystaticConfig from '../../keystatic.config';
import { MENU_CATEGORIES, type DietaryTag, type MenuCategory } from './menu-constants';

export const reader = createReader(process.cwd(), keystaticConfig);

const imageModules = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,gif}', {
  eager: true,
});

/** Turn a Keystatic image path ("/src/assets/images/...") into Astro image metadata for <Image>. */
export function resolveImage(path: string | null | undefined): ImageMetadata | undefined {
  if (!path) return undefined;
  const key = path.startsWith('/') ? path : `/${path}`;
  return imageModules[key]?.default;
}

const must = <T>(v: T | null, name: string): T => {
  if (v == null) throw new Error(`Missing CMS content: ${name}. Open /keystatic and save it once.`);
  return v;
};

export const getSettings = async () => must(await reader.singletons.settings.read(), 'Business details');
export const getHoursData = async () => must(await reader.singletons.hours.read(), 'Opening hours');
export const getAnnouncement = async () => reader.singletons.announcement.read();
export const getHome = async () => must(await reader.singletons.home.read(), 'Home page');
export const getCatering = async () => must(await reader.singletons.catering.read(), 'Catering page');
export const getRewards = async () => must(await reader.singletons.rewards.read(), 'Rewards');
export const getVisit = async () => must(await reader.singletons.visit.read(), 'Visit page');
export const getMenuSettings = async () => must(await reader.singletons.menuSettings.read(), 'Menu notes');
export const getSeasonal = async () => reader.singletons.seasonal.read();
export const getStory = async () => must(await reader.singletons.story.read({ resolveLinkedFiles: true }), 'Our Story');

export type MenuItem = {
  slug: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number | null;
  variants: { label: string; price: number | null }[];
  addOns: { label: string; price: number | null }[];
  tags: DietaryTag[];
  photo?: ImageMetadata;
  photoAlt: string;
  signature: boolean;
  placeholder: boolean;
  order: number;
};

export async function getMenu(): Promise<MenuItem[]> {
  const all = await reader.collections.menu.all();
  return all
    .filter(({ entry }) => entry.available)
    .map(({ slug, entry }) => ({
      slug,
      name: entry.name,
      category: entry.category as MenuCategory,
      description: entry.description,
      price: entry.price,
      variants: [...entry.variants],
      addOns: [...entry.addOns],
      tags: [...entry.tags] as DietaryTag[],
      photo: resolveImage(entry.photo),
      photoAlt: entry.photoAlt,
      signature: entry.signature,
      placeholder: entry.placeholder || entry.name.includes('[PLACEHOLDER]'),
      order: entry.order ?? 100,
    }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export async function getMenuByCategory() {
  const items = await getMenu();
  return MENU_CATEGORIES.map((c) => ({ ...c, items: items.filter((i) => i.category === c.value) }));
}

/** Today's date in Brisbane as YYYY-MM-DD (build time). */
const brisbaneToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Brisbane' }).format(new Date());

const inWindow = (start: string | null, end: string | null, today = brisbaneToday()) =>
  (!start || start <= today) && (!end || end >= today);

export async function getSpecials() {
  const all = await reader.collections.specials.all();
  return all
    .filter(({ entry }) => inWindow(entry.startDate, entry.endDate))
    .map(({ slug, entry }) => ({ slug, ...entry, photo: resolveImage(entry.photo) }));
}

export async function getReviews() {
  const all = await reader.collections.reviews.all();
  return all
    .map(({ slug, entry }) => ({ slug, ...entry, rating: Math.min(5, Math.max(1, entry.rating ?? 5)) }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

export async function getGallery() {
  const all = await reader.collections.gallery.all();
  return all
    .map(({ slug, entry }) => ({ slug, ...entry, src: resolveImage(entry.image) }))
    .filter((g) => g.src)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}

export async function getActiveAnnouncement() {
  const a = await getAnnouncement();
  if (!a || !a.enabled || !a.message) return null;
  // Date window is also re-checked in the browser so a scheduled bar disappears without a rebuild.
  return a;
}

export const formatPrice = (p: number | null | undefined) =>
  p == null ? '' : Number.isInteger(p) ? `${p}` : p.toFixed(2);
