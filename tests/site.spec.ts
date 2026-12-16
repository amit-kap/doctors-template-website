/** Launch checks on the built site: search and share tags, sitemap, robots, shipped files, and the readable-font setting. */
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
