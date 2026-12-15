/**
 * T62: no page loads an image over 200 KB, and every inline icon comes from an approved set:
 * Lucide, the ten animal icons, or the graphic kit's decorative shapes (hidden from assistive tech).
 */
import { test, expect } from '@playwright/test';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function routes(dir = 'dist', base = '/'): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  if (existsSync(join(dir, 'index.html'))) out.push(base);
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory() && !['_astro', 'images', 'assets', 'fonts'].includes(f)) out.push(...routes(p, `${base}${f}/`));
  }
  return out;
}

const ROUTES = routes();
const MAX_IMAGE = 200 * 1024;

for (const route of ROUTES) {
  for (const width of [1440, 390]) {
    test(`images on ${route} at ${width} are 200 KB or less`, async ({ page }) => {
      const sizes = new Map<string, number>();
      page.on('response', async (r) => {
        if (r.request().resourceType() !== 'image' || !r.url().startsWith('http://localhost')) return;
        const body = await r.body().catch(() => null);
        if (body) sizes.set(new URL(r.url()).pathname, body.length);
      });
      await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route);
      // Scroll through the page so lazy images load too.
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 600) await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForLoadState('networkidle');
      const big = [...sizes].filter(([, n]) => n > MAX_IMAGE).map(([u, n]) => `${u}: ${Math.round(n / 1024)} KB`);
      expect(big, big.join('\n')).toEqual([]);
    });
  }

  test(`icons on ${route} come from an approved set`, async ({ page }) => {
    await page.goto(route);
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll('svg')]
        .filter((s) => !s.parentElement?.closest('svg'))
        .filter((s) => {
          if (s.classList.contains('lucide')) return false; // Lucide
          if (s.parentElement?.closest('.animal')) return false; // the ten animal icons
          // The two brand marks the client approved as the exceptions to "Lucide only" (decisions #63, and WhatsApp before it):
          // WhatsAppIcon.astro (viewBox 2 2 20 20, one evenodd path) and WazeIcon.astro (viewBox 0 0 554 554). Decorative.
          const vb = s.getAttribute('viewBox');
          const decorative = s.getAttribute('aria-hidden') === 'true';
          if (decorative && vb === '2 2 20 20' && s.querySelectorAll('path').length === 1 && s.querySelector('path[fill-rule="evenodd"]')) return false; // WhatsApp
          if (decorative && vb === '0 0 554 554' && s.getAttribute('fill') === 'currentColor' && s.querySelectorAll('circle').length === 3) return false; // Waze
          const hidden = s.closest('[aria-hidden="true"]') !== null;
          const kit = s.matches('.orbit, [data-visit] svg, [data-kit]');
          return !(hidden && kit); // graphic kit shapes, decorative only
        })
        .map((s) => s.outerHTML.slice(0, 120)),
    );
    expect(bad, bad.join('\n')).toEqual([]);
  });
}
