import { site } from '../site.config';
import { canonicalHref, content, PAGES, type Ctx } from '../i18n';

/** Every indexed page: the main pages, then the surgery and guide pages. */
export const GET = () => {
  const urls = site.languages.flatMap((lang) => {
    const t = content[lang];
    const ctxs: Ctx[] = [
      ...PAGES.map((page): Ctx => ({ lang, page, t })),
      ...t.surgeries.map((x): Ctx => ({ lang, page: 'services', t, topic: { kind: 'surgery', slug: x.slug } })),
      ...t.guides.map((x): Ctx => ({ lang, page: 'services', t, topic: { kind: 'guides', slug: x.slug } })),
    ];
    return ctxs.map(canonicalHref);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
