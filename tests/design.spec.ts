/**
 * The site against the v2 Duet design, element by element and section by section.
 * Reference: the Duet artboard rendered by tests/duet/render.ts. Links: tests/duet/map/<artboard>.json.
 * Every check names the Duet node (id and layer name), so a failure says what to fix.
 */
import { test, expect, type Page, type Browser } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { design, openReference, walk } from './duet/render';
import { loadMap, isLayoutOnly, excluded, keySelector, DEFAULT_TOL, DEFAULT_VISUAL_MAX, type ArtboardMap } from './duet/map';

const STYLE_PROPS: Record<string, string[]> = {
  text: ['color', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'font-style', 'text-decoration-line'],
  frame: ['background-color', 'background-image', 'border-top-width', 'border-top-color', 'border-bottom-width', 'border-bottom-color', 'border-left-width', 'border-left-color', 'border-right-width', 'border-right-color', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'box-shadow', 'opacity'],
  rectangle: ['background-color', 'background-image', 'border-top-width', 'border-top-color', 'border-top-left-radius', 'border-bottom-right-radius', 'opacity'],
  image: ['object-fit', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'opacity'],
  svg: ['color', 'opacity'],
};

const heightFor = (w: number) => (w >= 1000 ? 900 : 844);
const label = (id: string) => `${id} "${design.nodes[id].name}"`;

/** The section a node sits in: the nearest listed section above it (or itself), else its depth-1 ancestor. */
function sectionOf(artboardId: string, id: string, sections?: string[]): string {
  if (sections) {
    for (let cur: string | null = id; cur; cur = design.nodes[cur].parentId) if (sections.includes(cur)) return cur;
  }
  let cur = id;
  while (design.nodes[cur].parentId && design.nodes[cur].parentId !== artboardId) cur = design.nodes[cur].parentId!;
  return cur;
}

interface Measure { found: boolean; visible: boolean; x: number; y: number; w: number; h: number; styles: Record<string, string>; text: string; tag: string }

/** Measures elements in a page. `targets`: [id, css, nth, sectionCss, sectionNth]. */
async function measure(page: Page, targets: [string, string, number, string, number][], props: Record<string, string[]>, types: Record<string, string>) {
  return page.evaluate(({ targets, props, types }) => {
    const out: Record<string, any> = {};
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
    for (const [id, sel, nth, ssel, snth] of targets) {
      // Only rendered elements count, so one key can name the desktop and the phone version of a part.
      const shown = (q: string) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length > 0);
      const el = shown(sel)[nth] as HTMLElement | undefined;
      const sec = shown(ssel)[snth] as HTMLElement | undefined;
      if (!el) { out[id] = { found: false }; continue; }
      const r = el.getBoundingClientRect();
      const s = sec ? sec.getBoundingClientRect() : { left: 0, top: -window.scrollY };
      const cs = getComputedStyle(el);
      const styles: Record<string, string> = {};
      for (const p of props[types[id]] || []) styles[p] = cs.getPropertyValue(p);
      if (types[id] === 'text') styles['font-family-rubik'] = /rubik/i.test(cs.fontFamily) ? 'yes' : cs.fontFamily;
      out[id] = { found: true, visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden', x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, styles, text: norm(el.innerText || ''), tag: el.tagName };
    }
    return out;
  }, { targets, props, types }) as Promise<Record<string, Measure>>;
}

async function prepareSite(page: Page, route: string, width: number, artboard: string) {
  await page.setViewportSize({ width, height: heightFor(width) });
  await page.goto(route);
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading=lazy]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => null)));
  });
  if (design.artboards[artboard].page === 'menu-open') {
    await page.locator('[data-duet="header.menu-button"]').click();
    await page.waitForTimeout(400);
  }
}

async function hide(page: Page, css: string) {
  if (css) await page.addStyleTag({ content: `${css}{visibility:hidden !important}` });
}

const ARTBOARDS = Object.entries(design.artboards).filter(([, a]) => a.route);

for (const [ab, meta] of ARTBOARDS) {
  const map = loadMap(ab);
  test.describe(`${meta.page} ${meta.width} (${ab} "${design.nodes[ab].name}")`, () => {
    test.skip(!map, `no map yet: tests/duet/map/${ab}.json`);
    const m = map as ArtboardMap;
    const all = walk(ab).filter((x) => x.depth > 0);
    const checked = () => all.filter((x) => !excluded(m, x.id) && m.nodes[x.id]).map((x) => x.id);

    test('coverage: every visible element and every section is linked, skipped with a reason, or pending', () => {
      const ids = new Set(all.map((x) => x.id));
      const problems: string[] = [];
      for (const x of all) {
        const n = design.nodes[x.id];
        if (excluded(m, x.id)) continue;
        if (m.ignore && x.id in m.ignore) continue;
        const required = (m.sections ? m.sections.includes(x.id) : x.depth === 1) || !isLayoutOnly(n);
        if (required && !m.nodes[x.id]) problems.push(`not linked: ${label(x.id)}`);
      }
      for (const id of [...Object.keys(m.nodes), ...Object.keys(m.skip || {}), ...Object.keys(m.ignore || {}), ...(m.pending || []), ...(m.sections || [])])
        if (!ids.has(id)) problems.push(`map names ${id}, which is not on this artboard`);
      for (const [id, why] of Object.entries(m.skip || {})) if (why.length < 10) problems.push(`skip ${id} needs a real reason`);
      expect(problems, problems.join('\n')).toEqual([]);
    });

    test('elements: size, place in section, styles and text match Duet', async ({ browser }) => {
      test.setTimeout(120_000);
      const ids = checked();
      const types = Object.fromEntries(ids.map((id) => [id, design.nodes[id].type]));
      const refTargets = ids.map((id) => {
        const sec = sectionOf(ab, id, m.sections);
        return [id, `[data-node="${id}"]`, 0, `[data-node="${sec}"]`, 0] as [string, string, number, string, number];
      });
      const siteTargets = ids.map((id) => {
        const k = keySelector(m.nodes[id]);
        const sec = sectionOf(ab, id, m.sections);
        const sk = m.nodes[sec] ? keySelector(m.nodes[sec]) : { css: 'body', nth: 0 };
        return [id, k.css, k.nth, sk.css, sk.nth] as [string, string, number, string, number];
      });
      const ctx = await browser.newContext({ reducedMotion: 'reduce' });
      const ref = await ctx.newPage();
      await openReference(ref, ab);
      const site = await ctx.newPage();
      await prepareSite(site, meta.route!, meta.width, ab);
      const R = await measure(ref, refTargets, STYLE_PROPS, types);
      const S = await measure(site, siteTargets, STYLE_PROPS, types);
      await ctx.close();

      const problems: string[] = [];
      for (const id of ids) {
        const r = R[id], s = S[id], n = design.nodes[id];
        const where = `${label(id)} → [data-duet="${m.nodes[id]}"]`;
        if (!s.found) { problems.push(`${where}: missing on the site`); continue; }
        if (!s.visible) { problems.push(`${where}: not visible on the site`); continue; }
        const tol = m.tolerance?.[id]?.px ?? DEFAULT_TOL;
        for (const [k, a, b] of [['width', r.w, s.w], ['height', r.h, s.h], ['x in section', r.x, s.x], ['y in section', r.y, s.y]] as const)
          if (Math.abs(a - b) > tol) problems.push(`${where}: ${k} ${b.toFixed(1)}, Duet ${a.toFixed(1)}`);
        for (const [p, v] of Object.entries(r.styles)) {
          // An svg inherits its colour; it matters only when Duet sets one (icons drawn in currentColor).
          if (n.type === 'svg' && p === 'color' && !('color' in n.styles)) continue;
          if (p === 'font-family-rubik') { if (s.styles[p] !== 'yes') problems.push(`${where}: font is ${s.styles[p]}, Duet Rubik`); continue; }
          const side = p.match(/^border-(top|bottom|left|right)-color$/)?.[1];
          if (side && r.styles[`border-${side}-width`] === '0px' && s.styles[`border-${side}-width`] === '0px') continue;
          if (s.styles[p] !== v) problems.push(`${where}: ${p} "${s.styles[p]}", Duet "${v}"`);
        }
        // A year is computed at build time (© line), so years compare as equal.
        const year = (x: string) => x.replace(/\b20\d\d\b/g, 'YYYY');
        if (n.type === 'text' && year(s.text) !== year(r.text)) problems.push(`${where}: text "${s.text}", Duet "${r.text}"`);
        if (n.type === 'image' && s.tag !== 'IMG' && s.tag !== 'PICTURE') problems.push(`${where}: is <${s.tag.toLowerCase()}>, Duet an image`);
      }
      expect(problems, `${problems.length} differences:\n${problems.join('\n')}`).toEqual([]);
    });

    test('sections: each section looks like Duet, pixel by pixel', async ({ browser }) => {
      test.setTimeout(180_000);
      const sections = (m.sections ?? all.filter((x) => x.depth === 1).map((x) => x.id)).filter((id) => !excluded(m, id) && m.nodes[id]);
      const ctx = await browser.newContext({ reducedMotion: 'reduce' });
      const ref = await ctx.newPage();
      await openReference(ref, ab);
      await hide(ref, (m.hideInVisual || []).map((id) => `[data-node="${id}"]`).join(','));
      const site = await ctx.newPage();
      await prepareSite(site, meta.route!, meta.width, ab);
      // Fixed corner buttons, and live third-party content (the map) that Duet draws as a still.
      await hide(site, '[data-duet-fixed], [data-duet-live]');
      const problems: string[] = [];
      for (const id of sections) {
        const k = keySelector(m.nodes[id]);
        const a = PNG.sync.read(await ref.locator(`[data-node="${id}"]`).screenshot({ animations: 'disabled' }));
        const b = PNG.sync.read(await site.locator(k.css).locator('visible=true').nth(k.nth).screenshot({ animations: 'disabled' }));
        const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
        const crop = (img: PNG) => { const o = new PNG({ width: w, height: h }); PNG.bitblt(img, o, 0, 0, w, h, 0, 0); return o; };
        const diff = new PNG({ width: w, height: h });
        const bad = pixelmatch(crop(a).data, crop(b).data, diff.data, w, h, { threshold: 0.15 });
        const ratio = bad / (Math.max(a.width, b.width) * Math.max(a.height, b.height)) + (a.width * a.height + b.width * b.height - 2 * w * h) / (2 * Math.max(a.width, b.width) * Math.max(a.height, b.height));
        const max = m.visual?.[id]?.max ?? DEFAULT_VISUAL_MAX;
        await test.info().attach(`${id}-diff.png`, { body: PNG.sync.write(diff), contentType: 'image/png' });
        if (ratio > max) {
          await test.info().attach(`${id}-duet.png`, { body: PNG.sync.write(a), contentType: 'image/png' });
          await test.info().attach(`${id}-site.png`, { body: PNG.sync.write(b), contentType: 'image/png' });
          problems.push(`${label(id)}: ${(ratio * 100).toFixed(1)}% of pixels differ (allowed ${(max * 100).toFixed(1)}%), site ${b.width}×${b.height}, Duet ${a.width}×${a.height}`);
        }
      }
      await ctx.close();
      expect(problems, problems.join('\n')).toEqual([]);
    });
  });
}

export type { Browser };
