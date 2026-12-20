import { canonicalHref, pageCtxs, updatedOf } from '../i18n';

/** Every indexed page with the date of its last text change. */
export const GET = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pageCtxs().map((c) => `  <url><loc>${canonicalHref(c)}</loc><lastmod>${updatedOf(c)}</lastmod></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
