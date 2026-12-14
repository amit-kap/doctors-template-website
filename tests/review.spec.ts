/**
 * Review sheet for Amit (T63): every v2 page artboard, Duet on the right and the site on the left,
 * full length, written to review/index.html (git-ignored). Runs only on request:
 *   REVIEW=1 npx playwright test tests/review.spec.ts
 */
import { test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { design, openReference, ROOT } from './duet/render';

const OUT = join(ROOT, 'review');
const pages = Object.entries(design.artboards).filter(([, a]) => a.route && a.route !== '/kit/');

test.skip(!process.env.REVIEW, 'set REVIEW=1 to build the review sheet');

test('build the v2 review sheet', async ({ browser }) => {
  test.setTimeout(600_000);
  mkdirSync(OUT, { recursive: true });
  const rows: string[] = [];
  for (const [id, a] of pages) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: a.width, height: a.width >= 1000 ? 900 : 844 } });
    const ref = await ctx.newPage();
    await openReference(ref, id);
    await ref.locator(`[data-node="${id}"]`).screenshot({ path: join(OUT, `${id}-duet.png`) });
    const site = await ctx.newPage();
    await site.goto(a.route!);
    await site.evaluate(async () => {
      document.querySelectorAll('img[loading=lazy]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode().catch(() => null)));
    });
    if (a.page === 'menu-open') {
      await site.locator('[data-duet="header.menu-button"]').click();
      await site.waitForTimeout(400);
      await site.screenshot({ path: join(OUT, `${id}-site.png`) });
    } else {
      await site.screenshot({ path: join(OUT, `${id}-site.png`), fullPage: true });
    }
    await ctx.close();
    rows.push(`<section><h2>${a.page} · ${a.width}px · <code>${a.route}</code></h2><div class="pair">
      <figure><figcaption>האתר</figcaption><img src="${id}-site.png" alt="" loading="lazy"></figure>
      <figure><figcaption>Duet</figcaption><img src="${id}-duet.png" alt="" loading="lazy"></figure></div></section>`);
  }
  writeFileSync(join(OUT, 'index.html'), `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><title>v2 review</title>
<style>body{font-family:system-ui;margin:24px;background:#eee}section{margin-block-end:48px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
figure{margin:0;background:#fff;padding:8px}img{inline-size:100%;block-size:auto;display:block}figcaption{font-weight:700;margin-block-end:8px}</style>
<h1>v2 – האתר מול Duet</h1>${rows.join('\n')}</html>`);
});
