import { PUBLIC_SITE_URL } from 'astro:env/client';

export const SITE_URL = (PUBLIC_SITE_URL || 'https://www.thebeanandleaf.com.au').replace(/\/$/, '');

export const NAV = [
  { href: '/menu', label: 'Menu' },
  { href: '/visit', label: 'Visit' },
  { href: '/catering', label: 'Catering' },
  { href: '/our-story', label: 'Our Story' },
  { href: '/rewards', label: 'Rewards' },
  { href: '/contact', label: 'Contact' },
] as const;

export const absoluteUrl = (path: string) => new URL(path, SITE_URL + '/').toString();

export const fullAddress = (s: { streetAddress: string; suburb: string; state: string; postcode: string }) =>
  `${s.streetAddress}, ${s.suburb} ${s.state} ${s.postcode}`;
