import { site, type Lang } from './site.config';
import he from './content/he';
import type { Content, Topic } from './content/types';

export const content: Record<Lang, Content> = { he };

/** Deploy base path without trailing slash: '' at the domain root, '/repo' on GitHub Pages. */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const RTL = new Set(['he', 'ar', 'yi', 'fa']);
export const dirOf = (lang: string) => (RTL.has(lang) ? 'rtl' : 'ltr');

export const PAGES = ['home', 'about', 'services', 'appointment', 'accessibility', 'privacy'] as const;
export type PageId = (typeof PAGES)[number];

/** Everything a component needs to render in the right language. */
export interface Ctx {
  lang: Lang;
  page: PageId;
  t: Content;
  /** Set on surgery / guide pages. */
  topic?: { kind: TopicKind; slug: string };
}

/** Build an internal link; switches language if asked. */
export function href(ctx: Pick<Ctx, 'lang'>, page: PageId, lang: Lang = ctx.lang, hash = '') {
  const langSeg = lang === site.languages[0] ? '' : `/${lang}`;
  const pageSeg = page === 'home' ? '/' : `/${page}/`;
  return `${BASE}${langSeg}${pageSeg}${hash}`;
}

export type TopicKind = 'surgery' | 'guides';
/** Link to a surgery or guide page. */
export function topicHref(ctx: Pick<Ctx, 'lang'>, kind: TopicKind, slug: string) {
  const langSeg = ctx.lang === site.languages[0] ? '' : `/${ctx.lang}`;
  return `${BASE}${langSeg}/${kind}/${slug}/`;
}

/** The page's public address (canonical link, sitemap). It ignores the deploy base path, so a demo copy points to the real site. */
export const canonicalHref = (ctx: Ctx) =>
  new URL((ctx.topic ? topicHref(ctx, ctx.topic.kind, ctx.topic.slug) : href(ctx, ctx.page)).slice(BASE.length), site.url).href;

/** Every indexed page, in order: the main pages, then the surgery and guide pages. The sitemap and llms.txt both list these. */
export const pageCtxs = (): Ctx[] =>
  site.languages.flatMap((lang) => {
    const t = content[lang];
    return [
      ...PAGES.map((page): Ctx => ({ lang, page, t })),
      ...t.surgeries.map((x): Ctx => ({ lang, page: 'services', t, topic: { kind: 'surgery', slug: x.slug } })),
      ...t.guides.map((x): Ctx => ({ lang, page: 'services', t, topic: { kind: 'guides', slug: x.slug } })),
    ];
  });

/** The surgery or guide a topic page shows. */
export const topicOf = (ctx: Ctx): Topic | undefined =>
  ctx.topic && (ctx.topic.kind === 'surgery' ? ctx.t.surgeries : ctx.t.guides).find((x) => x.slug === ctx.topic!.slug);

/** Date (YYYY-MM-DD) of the last real change to the page's text: sitemap <lastmod>, JSON-LD dateModified. */
export const updatedOf = (ctx: Ctx): string =>
  topicOf(ctx)?.updated ?? (ctx.page === 'accessibility' ? site.accessibility.statementUpdated : site.pageUpdated[ctx.page]);

/** The "book" target: the clinic's own booking system (new window) if set, else our request form. */
export function bookLink(ctx: Pick<Ctx, 'lang'>): { href: string; external: boolean } {
  const url = site.contact.bookingUrl;
  return url ? { href: url, external: true } : { href: href(ctx, 'appointment'), external: false };
}

export const whatsappHref = (text = '') =>
  site.contact.whatsapp ? `https://wa.me/${site.contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';

export const mapsHref = () =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.contact.mapsQuery)}`;
/** Google Maps embed (no API key). Loads Google's map in an iframe. */
export const mapsEmbedSrc = (lang: string) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(site.contact.mapsQuery)}&z=17&hl=${lang}&output=embed`;
/** Google Static Maps image: our own pin, no controls, shop labels hidden. Size is in CSS pixels (max 640), scale 2 for sharp screens. */
export const mapsStaticSrc = (lang: string, w: number, h: number) => {
  const q = encodeURIComponent(site.contact.mapsQuery);
  return `https://maps.googleapis.com/maps/api/staticmap?center=${q}&zoom=${site.contact.mapZoom}&size=${w}x${h}&scale=2`
    + `&language=${lang}&markers=color:0x1b1b1f%7C${q}&style=feature:poi.business%7Cvisibility:off&key=${site.contact.mapsStaticKey}`;
};
export const wazeHref = () => `https://waze.com/ul?q=${encodeURIComponent(site.contact.mapsQuery)}&navigate=yes`;

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { dateStyle: 'long' }).format(new Date(iso));
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Escape text and mark Latin-script runs as English inside Hebrew (WCAG 3.1.2). Use with set:html. */
export function latin(text: string, lang: string = 'he') {
  if (lang !== 'he') return esc(text);
  // Split on the raw text, so an entity such as &quot; is never cut by a Latin run.
  return text
    .split(/([A-Za-z][A-Za-z0-9.\-\/'’&; ]*[A-Za-z0-9.])/)
    .map((part, i) => (i % 2 ? `<span class="lt" lang="en" dir="ltr">${esc(part)}</span>` : esc(part)))
    .join('');
}
