/**
 * The fixed corner buttons: accessibility at the inline-start corner, WhatsApp over call at the inline-end corner.
 * Duet draws them inside a section at a viewport position, so the per-element design test cannot place them
 * (the maps skip them). This file tests what the design says about them instead:
 *   (a) size, colour, shadow and icon match Duet; 24px from the viewport edges (16px on phones); no motion;
 *   (b) at the end of the page each rests in the footer's last row, over no link or text;
 *   (c1) mid-page no control has its centre under a button (the strict whole-rectangle rule at 1440 only);
 *   (c2) Tab through the page at 390 and 1024: the focused control's centre is never under a button (WCAG 2.4.11);
 *   and the menu scrim of the open phone menu (Duet n3v2) lies over everything, corner buttons included.
 */
import { test, expect, type Page } from '@playwright/test';
import { design, openReference } from './duet/render';

const VIEWPORTS = [
  { w: 1440, h: 900, ab: 'n21v' },
  { w: 1024, h: 768, ab: 'n21v' },
  { w: 390, h: 844, ab: 'n3e0' },
];
const ROUTES = ['/', '/appointment/', '/surgery/tonsils/'];

/** First node under an artboard whose layer name matches. */
function named(ab: string, re: RegExp): string {
  const go = (id: string): string | null => {
    const n = design.nodes[id];
    if (re.test(n.name)) return id;
    for (const c of n.children) { const r = go(c); if (r) return r; }
    return null;
  };
  const id = go(ab);
  if (!id) throw new Error(`no node ${re} in ${ab}`);
  return id;
}

const PROPS = ['width', 'height', 'background-color', 'box-shadow', 'border-top-left-radius', 'color'];
/** Computed values of a Duet node and of the svg inside it. */
async function refButton(page: Page, id: string) {
  return page.evaluate(({ id, props }) => {
    const el = document.querySelector(`[data-node="${id}"]`)!;
    const svg = el.querySelector('svg')!;
    const cs = getComputedStyle(el), ss = getComputedStyle(svg);
    return {
      box: Object.fromEntries(props.slice(0, 5).map((p) => [p, cs.getPropertyValue(p)])),
      icon: { width: ss.width, height: ss.height, color: ss.color },
    };
  }, { id, props: PROPS });
}
async function siteButton(page: Page, key: string) {
  return page.evaluate(({ key, props }) => {
    const el = document.querySelector(`[data-duet="${key}"]`) as HTMLElement;
    const svg = el.querySelector('svg')!;
    const cs = getComputedStyle(el), ss = getComputedStyle(svg);
    const r = el.getBoundingClientRect();
    return {
      box: Object.fromEntries(props.slice(0, 5).map((p) => [p, cs.getPropertyValue(p)])),
      icon: { width: ss.width, height: ss.height, color: ss.color },
      rect: { left: r.left, right: window.innerWidth - r.right, top: r.top, bottom: window.innerHeight - r.bottom, width: r.width, height: r.height },
      motion: { transition: cs.transitionDuration, animation: cs.animationName },
      fixed: getComputedStyle(el.closest('[data-duet-fixed]') ?? el).position === 'fixed',
    };
  }, { key, props: PROPS });
}

/** Loads every image now, so the page does not grow while the test scrolls. */
const settle = (page: Page) => page.evaluate(async () => {
  document.querySelectorAll('img[loading=lazy]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => null)));
});
const scrollTo = async (page: Page, y: number) => {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
};
const maxScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

for (const vp of VIEWPORTS) {
  test.describe(`corner buttons at ${vp.w}×${vp.h}`, () => {
    const edge = vp.w >= 1024 ? 24 : 16;
    const size = vp.w >= 1024 ? 56 : 48;

    test('(a) size, colour, shadow and icon match Duet; 24px (16 on phones) from the edges; nothing moves', async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: 'reduce' });
      const ref = await ctx.newPage();
      await openReference(ref, vp.ab);
      const R = {
        a11y: await refButton(ref, named(vp.ab, /^Fixed – Accessibility button/)),
        whatsapp: await refButton(ref, named(vp.ab, /^WhatsApp floating button/)),
        call: await refButton(ref, named(vp.ab, /^Call floating button/)),
      };
      const keys = { a11y: 'fab.a11y', whatsapp: 'fab.whatsapp', call: 'fab.call' } as const;
      const problems: string[] = [];
      for (const route of ROUTES) {
        const page = await ctx.newPage();
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.goto(route);
        const rects: Record<string, { left: number; right: number; top: number; bottom: number }> = {};
        for (const name of ['a11y', 'whatsapp', 'call'] as const) {
          const s = await siteButton(page, keys[name]);
          const where = `${route} ${name}`;
          for (const [p, v] of Object.entries(R[name].box)) if (s.box[p] !== v) problems.push(`${where}: ${p} "${s.box[p]}", Duet "${v}"`);
          for (const [p, v] of Object.entries(R[name].icon)) if ((s.icon as Record<string, string>)[p] !== v) problems.push(`${where}: icon ${p} "${(s.icon as Record<string, string>)[p]}", Duet "${v}"`);
          if (!s.fixed) problems.push(`${where}: not position: fixed inside [data-duet-fixed]`);
          if (parseFloat(s.motion.transition) !== 0 || s.motion.animation !== 'none') problems.push(`${where}: moves (transition ${s.motion.transition}, animation ${s.motion.animation})`);
          if (Math.abs(s.rect.width - size) > 0.5 || Math.abs(s.rect.height - size) > 0.5) problems.push(`${where}: ${s.rect.width}×${s.rect.height}, expected ${size}×${size}`);
          if (Math.abs(s.rect.bottom - edge) > 0.5 && name !== 'whatsapp') problems.push(`${where}: ${s.rect.bottom}px from the bottom, expected ${edge}`);
          rects[name] = s.rect;
          // RTL: the accessibility button is at the right (inline start), the contact buttons at the left.
          if (name === 'a11y' && Math.abs(s.rect.right - edge) > 0.5) problems.push(`${where}: ${s.rect.right}px from the right edge, expected ${edge}`);
          if (name !== 'a11y' && Math.abs(s.rect.left - edge) > 0.5) problems.push(`${where}: ${s.rect.left}px from the left edge, expected ${edge}`);
        }
        // WhatsApp sits 8px over the call button.
        if (Math.abs(rects.whatsapp.bottom - (edge + size + 8)) > 0.5) problems.push(`${route}: WhatsApp is ${rects.whatsapp.bottom}px from the bottom, expected ${edge + size + 8}`);
        // They do not move with the scroll.
        await scrollTo(page, Math.min(500, await maxScroll(page)));
        const after = await siteButton(page, 'fab.call');
        if (Math.abs(after.rect.top - rects.call.top) > 0.5) problems.push(`${route}: call button moved on scroll`);
        await page.close();
      }
      await ctx.close();
      expect(problems, problems.join('\n')).toEqual([]);
    });

    for (const route of ROUTES) {
      test(`(b) ${route} at the end of the page each button rests in the footer's last row, over no link or text`, async ({ page }) => {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(route);
        await settle(page);
        await scrollTo(page, await maxScroll(page));
        const info = await page.evaluate(() => {
          const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
          const fabs = Object.fromEntries(['fab.a11y', 'fab.whatsapp', 'fab.call'].map((k) => [k, rect(document.querySelector(`[data-duet="${k}"]`)!)]));
          const row = rect(document.querySelector('[data-duet="footer.dock-row"]')!);
          const spotA11y = rect(document.querySelector('[data-fab-spot="a11y"]')!);
          const spotContact = rect(document.querySelector('[data-fab-spot="contact"]')!);
          // Every line of text and every link in the footer.
          const footer = document.querySelector('[data-duet="footer"]')!;
          const boxes: { what: string; l: number; r: number; t: number; b: number }[] = [];
          const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent?.trim()) continue;
            const range = document.createRange(); range.selectNodeContents(n);
            for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) boxes.push({ what: `text "${n.textContent.trim().slice(0, 24)}"`, l: r.left, r: r.right, t: r.top, b: r.bottom });
          }
          return { fabs, row, spotA11y, spotContact, boxes, scrollEnd: Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 1 };
        });
        expect(info.scrollEnd, 'scrolled to the very end').toBe(true);
        const problems: string[] = [];
        for (const [k, f] of Object.entries(info.fabs)) {
          if (f.l < info.row.l - 1 || f.r > info.row.r + 1 || f.t < info.row.t - 1 || f.b > info.row.b + 1) problems.push(`${k} is outside the footer's last row`);
          for (const b of info.boxes) {
            const w = Math.min(f.r, b.r) - Math.max(f.l, b.l), h = Math.min(f.b, b.b) - Math.max(f.t, b.t);
            if (w > 1 && h > 1) problems.push(`${k} covers ${b.what} by ${w.toFixed(0)}×${h.toFixed(0)}px`);
          }
        }
        // The contact buttons sit exactly on their spot; the accessibility button in the spot's column.
        const stack = { l: info.fabs['fab.call'].l, r: info.fabs['fab.call'].r, t: info.fabs['fab.whatsapp'].t, b: info.fabs['fab.call'].b };
        for (const [side, a, b] of [['left', stack.l, info.spotContact.l], ['right', stack.r, info.spotContact.r], ['top', stack.t, info.spotContact.t], ['bottom', stack.b, info.spotContact.b]] as const)
          if (Math.abs(a - b) > 3) problems.push(`contact buttons ${side} ${a.toFixed(1)}, their spot ${b.toFixed(1)}`);
        // Each button sits exactly in its spot (within 3px).
        const a11y = info.fabs['fab.a11y'];
        for (const [side, a, b] of [['left', a11y.l, info.spotA11y.l], ['right', a11y.r, info.spotA11y.r], ['top', a11y.t, info.spotA11y.t], ['bottom', a11y.b, info.spotA11y.b]] as const)
          if (Math.abs(a - b) > 3) problems.push(`accessibility button ${side} ${a.toFixed(1)}, its spot ${b.toFixed(1)}`);
        expect(problems, problems.join('\n')).toEqual([]);
      });

      test(`(c1) ${route} mid-page ${vp.w === 1440 ? 'the buttons cover no control' : 'no control has its centre under a button'}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(route);
        await settle(page);
        const end = await maxScroll(page);
        const problems: string[] = [];
        // From the top to one screen above the end (the end itself is test (b)), in steps of a bit under a screen.
        const stop = Math.max(0, end - vp.h);
        const positions = new Set<number>([0]);
        for (let y = 0; y < stop; y += Math.round(vp.h * 0.7)) positions.add(y);
        positions.add(stop);
        for (const y of positions) {
          await scrollTo(page, y);
          const hits = await page.evaluate((strict) => {
            const fabs = ['fab.a11y', 'fab.whatsapp', 'fab.call'].map((k) => [k, document.querySelector(`[data-duet="${k}"]`)!.getBoundingClientRect()] as const);
            const out: string[] = [];
            const sel = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';
            for (const el of document.querySelectorAll(sel)) {
              if (el.closest('[data-duet-fixed]') || el.closest('dialog:not([open])')) continue;
              const cs = getComputedStyle(el);
              if (cs.visibility === 'hidden' || cs.display === 'none') continue;
              // A control's visible part: its box when it draws one, else its lines of text.
              const drawn = el.matches('input, select, textarea, button, summary, [role="button"]') || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none';
              let rects: DOMRect[] = [];
              if (drawn || !el.textContent?.trim()) rects = [el.getBoundingClientRect()];
              else {
                // Its lines of text and its icons, not the empty space of boxes that stretch past them.
                const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); rects.push(...r.getClientRects()); }
                el.querySelectorAll('svg, img').forEach((i) => rects.push(i.getBoundingClientRect()));
              }
              if (!strict) {
                // WCAG 2.4.11: a control may be partly covered, but its centre must stay clear.
                const c = el.getBoundingClientRect();
                const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
                if (c.width >= 2 && c.height >= 2) for (const [k, f] of fabs)
                  if (cx >= f.left && cx <= f.right && cy >= f.top && cy <= f.bottom) out.push(`${k} is over the centre of <${el.tagName.toLowerCase()}> "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28)}"`);
                continue;
              }
              for (const b of rects) {
                if (b.width < 2 || b.height < 2) continue;
                for (const [k, f] of fabs) {
                  const w = Math.min(f.right, b.right) - Math.max(f.left, b.left), h = Math.min(f.bottom, b.bottom) - Math.max(f.top, b.top);
                  if (w > 4 && h > 4) out.push(`${k} covers <${el.tagName.toLowerCase()}> "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28)}" by ${w.toFixed(0)}×${h.toFixed(0)}px`);
                }
              }
            }
            return [...new Set(out)];
          }, vp.w === 1440);
          for (const h of hits) problems.push(`scroll ${y}: ${h}`);
        }
        expect(problems, problems.join('\n')).toEqual([]);
      });

    if (vp.w !== 1440) {
      test(`(c2) ${route} Tab through the page: the focused control's centre is never under a button`, async ({ page }) => {
        test.setTimeout(90_000);
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(route);
        await settle(page);
        const problems: string[] = [];
        const seen = new Set<string>();
        for (let i = 0; i < 400; i++) {
          await page.keyboard.press('Tab');
          const r = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            if (!el || el === document.body) return null;
            if (el.closest('[data-duet-fixed]')) return { fixed: true, label: '' };
            const c = el.getBoundingClientRect();
            const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
            const label = `<${el.tagName.toLowerCase()}> "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28)}"`;
            const under = ['fab.a11y', 'fab.whatsapp', 'fab.call'].filter((k) => { const f = document.querySelector(`[data-duet="${k}"]`)!.getBoundingClientRect(); return cx >= f.left && cx <= f.right && cy >= f.top && cy <= f.bottom; });
            return { fixed: false, label, under, id: `${label}@${Math.round(c.left)},${Math.round(c.top + scrollY)}` };
          });
          if (!r) { if (i > 3 && seen.size > 0) break; continue; }
          if (r.fixed) continue;
          if (seen.has(r.id!)) break; // wrapped around
          seen.add(r.id!);
          if (r.under!.length) problems.push(`focus on ${r.label}: centre under ${r.under!.join(', ')}`);
        }
        expect(seen.size, 'tabbed through some controls').toBeGreaterThan(5);
        expect(problems, problems.join('\n')).toEqual([]);
      });
    }
    }
  });
}

test('the open phone menu: the scrim (Duet n3v2) covers the screen and the corner buttons', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const ref = await ctx.newPage();
  await openReference(ref, 'n3p7');
  const refScrim = await ref.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('[data-node="n3v2"]')!);
    return { bg: cs.backgroundColor, w: cs.width, h: cs.height };
  });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('[data-duet="menu.scrim"]')).toBeHidden();
  await page.locator('[data-duet="header.menu-button"]').click();
  const s = await page.evaluate(() => {
    const el = document.querySelector('[data-duet="menu.scrim"]') as HTMLElement;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const a11y = document.querySelector('[data-duet="fab.a11y"]')!.getBoundingClientRect();
    const call = document.querySelector('[data-duet="fab.call"]')!.getBoundingClientRect();
    const top = (r: DOMRect) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { bg: cs.backgroundColor, w: r.width, h: r.height, x: r.left, y: r.top, onA11y: top(a11y) === el, onCall: top(call) === el };
  });
  expect(s.bg).toBe(refScrim.bg);
  expect([s.x, s.y, s.w, s.h]).toEqual([0, 0, parseFloat(refScrim.w), parseFloat(refScrim.h)]);
  expect(s.onA11y, 'the scrim is over the accessibility button').toBe(true);
  expect(s.onCall, 'the scrim is over the call button').toBe(true);
  // Escape closes the menu and the scrim with it.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-duet="menu.scrim"]')).toBeHidden();
  await expect(page.locator('[data-duet="header.menu-button"]')).toHaveAttribute('aria-expanded', 'false');
  await ctx.close();
});

/** Wider than the 1440 drawing: the footer keeps the centred 1440 column, and the corner buttons stay at the screen edges outside it. */
for (const width of [1920, 1500]) {
  test(`at ${width} the footer and its last row sit in the centre column and the corner buttons stay at the screen edges, over no footer text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => {
      const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      const vw = document.documentElement.clientWidth;
      const footer = document.querySelector('[data-duet="footer"]')!;
      const fabs = ['fab.a11y', 'fab.whatsapp', 'fab.call'].map((k) => ({ k, ...rect(document.querySelector(`[data-duet="${k}"]`)!) }));
      const boxes: { l: number; r: number; t: number; b: number; what: string }[] = [];
      const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent?.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) boxes.push({ what: n.textContent.trim().slice(0, 24), l: r.left, r: r.right, t: r.top, b: r.bottom });
      }
      return { vw, footer: rect(footer), cols: rect(document.querySelector('[data-duet="footer.columns"]')!), dock: rect(document.querySelector('[data-duet="footer.dock"]')!), fabs, boxes };
    });
    const problems: string[] = [];
    const w = info.footer.r - info.footer.l;
    if (Math.abs(w - 1440) > 1) problems.push(`footer is ${w}px wide, expected 1440`);
    if (Math.abs(info.footer.l - (info.vw - info.footer.r)) > 1) problems.push(`footer is not centred: ${info.footer.l} / ${info.vw - info.footer.r}`);
    for (const side of ['l', 'r'] as const)
      if (Math.abs(info.dock[side] - info.cols[side]) > 1) problems.push(`last row ${side} edge ${info.dock[side]}, columns ${info.cols[side]}`);
    if (Math.abs(info.cols.l - (info.vw - info.cols.r)) > 1) problems.push('footer columns are not centred');
    for (const f of info.fabs) {
      const edge = Math.min(f.l, info.vw - f.r);
      if (Math.abs(edge - 24) > 1) problems.push(`${f.k} is ${edge}px from the screen edge, expected 24`);
      for (const b of info.boxes) {
        const ow = Math.min(f.r, b.r) - Math.max(f.l, b.l), oh = Math.min(f.b, b.b) - Math.max(f.t, b.t);
        if (ow > 1 && oh > 1) problems.push(`${f.k} covers "${b.what}"`);
      }
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
}
