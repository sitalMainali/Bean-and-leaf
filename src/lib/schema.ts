import type { HoursData } from './hours';
import { toOpeningHoursSpecification } from './hours';
import { SITE_URL, absoluteUrl } from './site';

type Settings = {
  name: string;
  tagline: string;
  phoneE164: string;
  email: string;
  streetAddress: string;
  suburb: string;
  state: string;
  postcode: string;
  latitude: number | null;
  longitude: number | null;
  priceRange: string;
  instagram: string;
  facebookUrl: string | null;
  googleMapsUrl: string | null;
};

/** JSON-LD for the cafe, generated from CMS settings + hours so it never drifts from what's shown on the page. */
export function cafeSchema(s: Settings, hours: HoursData) {
  const sameAs = [s.instagram && `https://www.instagram.com/${s.instagram}/`, s.facebookUrl].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    '@id': `${SITE_URL}/#cafe`,
    name: s.name,
    description: s.tagline,
    url: SITE_URL + '/',
    telephone: s.phoneE164,
    ...(s.email ? { email: s.email } : {}),
    image: [absoluteUrl('/og/home.png')],
    logo: absoluteUrl('/icon-512.png'),
    priceRange: s.priceRange,
    servesCuisine: ['Cafe', 'Breakfast', 'Brunch', 'Australian', 'Coffee', 'Vegan options', 'Gluten-free options'],
    acceptsReservations: false,
    hasMenu: absoluteUrl('/menu'),
    menu: absoluteUrl('/menu'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.streetAddress,
      addressLocality: s.suburb,
      addressRegion: s.state,
      postalCode: s.postcode,
      addressCountry: 'AU',
    },
    ...(s.latitude != null && s.longitude != null
      ? { geo: { '@type': 'GeoCoordinates', latitude: s.latitude, longitude: s.longitude } }
      : {}),
    ...(s.googleMapsUrl ? { hasMap: s.googleMapsUrl } : {}),
    areaServed: ['Cleveland', 'Redlands Coast', 'Redland City'],
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Dog friendly (outdoor seating)', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Outdoor seating', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Kid friendly', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Licensed', value: false },
    ],
    openingHoursSpecification: toOpeningHoursSpecification(hours),
    sameAs,
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}
