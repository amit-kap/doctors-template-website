/** Launch checks on the built site: search and share tags, sitemap, robots, llms.txt, structured data, analytics, shipped files, and the readable-font setting. */
import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

const origin = readFileSync('src/site.config.ts', 'utf8').match(/url: '([^']+)'/)![1];
const paths = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const built = (readdirSync('dist', { recursive: true }) as string[])
  .filter((f) => f.endsWith('index.html')).map((f) => `/${f.replace(/index\.html$/, '')}`);

test('the sitemap lists every page except the hidden kit sheet, and robots.txt points to it', async ({ request }) => {
  expect([...paths].sort()).toEqual(built.filter((p) => p !== '/kit/').sort());
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
});

test('every page has its own title and description, the right public address and a share image that exists', async ({ page, request }) => {
  const seen = { title: new Set<string>(), description: new Set<string>() };
  const meta = (sel: string, attr = 'content') => page.locator(sel).getAttribute(attr);
  for (const path of paths) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const description = (await meta('meta[name="description"]'))!;
    expect(description.length, path).toBeGreaterThan(40);
    expect(description.length, path).toBeLessThanOrEqual(160);
    seen.title.add(await page.title());
    seen.description.add(description);
    expect(await meta('link[rel="canonical"]', 'href')).toBe(origin + path);
    expect(await meta('meta[property="og:url"]')).toBe(origin + path);
    expect((await request.get(new URL((await meta('meta[property="og:image"]'))!).pathname)).ok()).toBe(true);
  }
  expect(seen.title.size).toBe(paths.length);
  expect(seen.description.size).toBe(paths.length);
});

test('the kit sheet and the 404 page stay out of search', async ({ page }) => {
  for (const path of ['/kit/', '/404.html']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test('the tab icon and the phone home-screen icon exist', async ({ page, request }) => {
  await page.goto('/');
  for (const rel of ['icon', 'apple-touch-icon']) {
    const res = await request.get((await page.locator(`link[rel="${rel}"]`).getAttribute('href'))!);
    expect(res.headers()['content-type']).toBe('image/png');
  }
});

test('every image that ships is used by a page', () => {
  const html = (readdirSync('dist', { recursive: true }) as string[]).filter((f) => f.endsWith('.html')).map((f) => readFileSync(`dist/${f}`, 'utf8')).join('');
  expect(readdirSync('dist/_astro').filter((f) => /\.(webp|jpe?g|png|avif)$/.test(f) && !html.includes(f))).toEqual([]);
});

test('phones do not download the desktop-only head image', async ({ page }) => {
  const images: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'image') images.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/services/', { waitUntil: 'networkidle' });
  expect(images.filter((u) => u.includes('v2-head-'))).toEqual([]);
});

test('the "readable font" setting changes the font of the page and of the panel', async ({ page }) => {
  await page.goto('/');
  const fonts = () => page.evaluate(() => ['h1', '[data-duet="header.name"]', '.v2-footer', '#a11y-dialog'].map((s) => getComputedStyle(document.querySelector(s)!).fontFamily.split(',')[0]));
  expect((await fonts())[0]).toContain('Rubik');
  await page.locator('[data-a11y-open]').first().click();
  await page.locator('[data-a11y-toggle="readable"]').click();
  expect(await fonts()).toEqual(['Arial', 'Arial', 'Arial', 'Arial']);
});

const lastmods = Object.fromEntries([...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]*)<\/lastmod>/g)].map((m) => [new URL(m[1]).pathname, m[2]]));
const squash = (x: string) => x.replace(/\s+/g, ' ').trim();

test('every sitemap line has a real last-change date that is not in the future', () => {
  expect(Object.keys(lastmods).sort()).toEqual([...paths].sort());
  const today = new Date().toISOString().slice(0, 10);
  for (const [path, d] of Object.entries(lastmods)) {
    expect(d, path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(d).toISOString().slice(0, 10), path).toBe(d);
    expect(d <= today, path).toBe(true);
  }
});

test('robots.txt has one group for every crawler: open, except /api/, with the sitemap', async ({ request }) => {
  const lines = (await (await request.get('/robots.txt')).text()).split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  expect(lines).toEqual(['User-agent: *', 'Allow: /', 'Disallow: /api/', `Sitemap: ${origin}/sitemap.xml`]);
});

test('llms.txt follows llmstxt.org, lists every sitemap page, and is served as UTF-8 text', async ({ request }) => {
  const text = await (await request.get('/llms.txt')).text();
  expect(text).toMatch(/^# \S/);
  expect(text).toMatch(/\n> \S/);
  expect(text.match(/^## /gm)?.length).toBeGreaterThanOrEqual(3);
  for (const path of paths) expect(text, path).toContain(`](${origin}${path})`);
  expect(readFileSync('public/_headers', 'utf8')).toMatch(/^\/llms\.txt\n\s+Content-Type: text\/plain; charset=utf-8$/m);
});

test('every page has structured data that parses, links only to nodes it defines, and matches the page', async ({ page }) => {
  for (const path of paths) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const scripts = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((e) => e.textContent ?? ''));
    expect(scripts, path).toHaveLength(1);
    const data = JSON.parse(scripts[0]);
    expect(data['@context']).toBe('https://schema.org');
    const nodes: Record<string, any>[] = data['@graph'];
    const ids = new Set(nodes.map((n) => n['@id']));
    expect(ids.size, path).toBe(nodes.length);
    const refs: string[] = [];
    (function walk(v: unknown) {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (Object.keys(o).length === 1 && '@id' in o) refs.push(o['@id'] as string);
        else Object.values(o).forEach(walk);
      }
    })(nodes);
    expect(refs.filter((r) => !ids.has(r)), path).toEqual([]);
    for (const id of ['#website', '#clinic', '#doctor']) expect(ids.has(origin + '/' + id), path).toBe(true);
    const web = nodes.find((n) => String(n['@id']).endsWith('#webpage'))!;
    expect(web.url, path).toBe(origin + path);
    expect(web.dateModified, path).toBe(lastmods[path]);
    expect(web.name, path).toBe(await page.title());
    expect(nodes.some((n) => n['@type'] === 'BreadcrumbList'), path).toBe(path !== '/');
    if (path.startsWith('/surgery/') || path.startsWith('/guides/')) expect(web.author, path).toEqual({ '@id': `${origin}/#doctor` });

    // The FAQ in the data is the FAQ on the page, word for word.
    const shown = await page.locator('[data-duet="faq.item"]').evaluateAll((items) =>
      items.map((d) => ({
        q: d.querySelector('summary')!.textContent ?? '',
        a: [...d.querySelectorAll('.answer, .faq-a p')].map((c) => c.textContent ?? '').join(' '),
      })));
    const faq = nodes.find((n) => n['@type'] === 'FAQPage');
    expect(faq?.mainEntity?.map((x: any) => ({ q: squash(x.name), a: squash(x.acceptedAnswer.text) })) ?? [], path)
      .toEqual(shown.map((x) => ({ q: squash(x.q), a: squash(x.a) })));
  }
});

test('the 404 page and the kit sheet have no structured data', async ({ page }) => {
  for (const path of ['/kit/', '/404.html']) {
    await page.goto(path);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  }
});

test('the privacy page tells about visit counting when it is on, and no page loads the script itself (Cloudflare adds it)', () => {
  const on = /analytics: \{ cloudflare: true \}/.test(readFileSync('src/site.config.ts', 'utf8'));
  expect(readFileSync('dist/privacy/index.html', 'utf8').includes('Cloudflare Web Analytics')).toBe(on);
  const html = (readdirSync('dist', { recursive: true }) as string[]).filter((f) => f.endsWith('.html')).map((f) => readFileSync(`dist/${f}`, 'utf8'));
  expect(html.length).toBeGreaterThan(0);
  for (const h of html) expect(h).not.toContain('cloudflareinsights');
});
