/**
 * Generated Open Graph images (1200×630) for social sharing, built at build time with satori + resvg.
 * One per page: /og/home.png, /og/menu.png, …
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import hours from '../../content/hours/index.json';
import { DAY_KEYS, formatTime, type HoursData } from '../../lib/hours';

const earliest = DAY_KEYS.map((k) => (hours as unknown as HoursData)[k]).filter((d) => !d.closed).map((d) => d.open).sort()[0];

const PAGES: Record<string, { eyebrow: string; title: string }> = {
  home: { eyebrow: 'Bloomfield St, Cleveland QLD', title: 'Good coffee. Proper breakfast.' },
  menu: { eyebrow: 'Served all day', title: 'The menu.' },
  visit: { eyebrow: 'Opposite the Cleveland Markets', title: 'Come and visit.' },
  catering: { eyebrow: 'Catering Cleveland', title: 'Office morning teas, platters & coffee runs.' },
  'our-story': { eyebrow: 'Since 2014', title: 'New owner, same great coffee.' },
  rewards: { eyebrow: 'Rewards', title: 'Join the list. Your next coffee’s on us.' },
  contact: { eyebrow: '(07) 3821 0006', title: 'Say hello.' },
};

export const getStaticPaths: GetStaticPaths = () => Object.keys(PAGES).map((slug) => ({ params: { slug } }));

const root = process.cwd();
const font = (p: string) => readFileSync(resolve(root, 'node_modules', p));
const display = font('@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff');
const body = font('@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff');
const logo = `data:image/png;base64,${readFileSync(resolve(root, 'src/assets/brand/logo-mark.png')).toString('base64')}`;

// satori accepts a React-element-like tree; build it without JSX to keep this a .ts file.
type El = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): El => ({
  type,
  props: { style, children, ...extra },
});

export const GET: APIRoute = async ({ params }) => {
  const page = PAGES[params.slug as string] ?? PAGES.home!;
  // Satori doesn't subtract padding from percentage sizes, so the content box is sized explicitly.
  const inner = h(
    'div',
    { width: 1056, height: 502, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' },
    [
      h('div', { display: 'flex', alignItems: 'center', gap: 20 }, [
        h('img', { width: 88, height: 88 }, undefined, { src: logo, width: 88, height: 88 }),
        h('div', { display: 'flex', flexDirection: 'column' }, [
          h('div', { fontFamily: 'Display', fontSize: 40, color: '#1f4a2c', lineHeight: 1 }, 'The Bean & Leaf'),
          h('div', { fontSize: 20, letterSpacing: 5, color: '#5c534b', marginTop: 6 }, 'CAFE · CLEVELAND'),
        ]),
      ]),
      h('div', { display: 'flex', flexDirection: 'column' }, [
        h('div', { fontSize: 26, letterSpacing: 4, color: '#b43a16', textTransform: 'uppercase' }, page.eyebrow),
        h('div', { fontFamily: 'Display', fontSize: page.title.length > 32 ? 76 : 96, lineHeight: 1, color: '#1e1a17', marginTop: 18, letterSpacing: -2 }, page.title),
      ]),
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, color: '#1e1a17' }, [
        h('div', { display: 'flex' }, 'Wolff specialty coffee · All-day breakfast · Dog friendly'),
        h('div', { display: 'flex', background: '#e4572e', color: '#1e1a17', padding: '12px 24px', borderRadius: 999 }, earliest ? `Open from ${formatTime(earliest)}` : 'Cleveland QLD'),
      ]),
    ],
  );
  const tree = h('div', { width: 1200, height: 630, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fdf8eb', fontFamily: 'Body' }, [inner]);

  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Display', data: display, weight: 800, style: 'normal' },
      { name: 'Body', data: body, weight: 700, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
