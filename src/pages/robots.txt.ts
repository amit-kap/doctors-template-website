import { site } from '../site.config';

/** One group for every crawler. It deliberately includes AI search and assistant crawlers (OAI-SearchBot, ClaudeBot, PerplexityBot…): the clinic wants to be found and quoted there. /kit/ stays open so its noindex can be read. */
export const GET = () =>
  new Response(`# All crawlers, AI search and assistant crawlers included, are welcome on purpose.\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL('/sitemap.xml', site.url)}\n`);
