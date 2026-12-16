/**
 * T63: keyboard, focus and the accessibility panel on every built page.
 *  - The skip link is the first Tab stop and moves focus to the main content.
 *  - Every Tab stop shows a visible focus indicator and is not hidden under the
 *    pinned header or a corner button (WCAG 2.4.7, 2.4.11).
 *  - axe stays at 0 A/AA violations with high contrast, and with every panel setting on (docs/prd.md criterion 2).
 *  - With text at 200% there is no sideways scroll at 320px (criterion 3).
 *  - At 320px, and with text at 200% on phone and desktop, no text is cut off by its box or the screen.
 */
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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
const ALL_ON = { contrast: true, mono: true, links: true, readable: true, spacing: true, motion: true, focus: true, scale: 2 };

async function withPanel(page: Page, state: object) {
  await page.addInitScript((s) => localStorage.setItem('a11y', JSON.stringify(s)), state);
}

/** What a focus indicator can change, on the element, its parent and its label. */
const LOOK = `(el) => [el, el.parentElement, el.closest('label')].filter(Boolean).map((e) => {
  const s = getComputedStyle(e);
  return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join('|');
}).join('#')`;

for (const route of ROUTES) {
  for (const width of [1440, 390]) {
    test(`keyboard ${route} at ${width}: skip link, visible and unobscured focus`, async ({ page, browserName }) => {
      // Safari's Tab skips links unless the user turns that on in its settings; Option+Tab always visits them.
      const TAB = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route);

      await page.keyboard.press(TAB);
      expect(await page.evaluate(() => document.activeElement?.classList.contains('skip-link')), 'first Tab stop is the skip link').toBe(true);
      await page.keyboard.press('Enter');
      expect(await page.evaluate(() => location.hash), 'skip link goes to #main').toBe('#main');

      await page.goto(route);
      const problems: string[] = [];
      const seen = new Set<unknown>();
      for (let i = 0; i < 250; i++) {
        await page.keyboard.press(TAB);
        const info = await page.evaluate(`(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const look = ${LOOK};
          const focused = look(el);
          const id = el.outerHTML.slice(0, 90);
          const r = el.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          const hit = document.elementFromPoint(x, y);
          const covered = r.width > 0 && !(hit && (hit === el || el.contains(hit) || hit.contains(el) || (el.labels && [...el.labels].some((l) => l.contains(hit)))));
          const inView = r.bottom > 0 && r.top < innerHeight;
          return { id, focused, covered, inView, by: hit ? hit.outerHTML.slice(0, 60) : '' };
        })()`);
        if (!info) break;
        const { id, focused, covered, inView, by } = info as { id: string; focused: string; covered: boolean; inView: boolean; by: string };
        if (seen.has(id) && i > 5) break; // wrapped around
        seen.add(id);
        // Compare with the same element unfocused, then put focus back to continue the Tab order.
        const unfocused = await page.evaluate(`(() => { const el = document.activeElement; window.__f = el; el.blur(); return (${LOOK})(el); })()`);
        await page.evaluate(`window.__f.focus({ focusVisible: true })`);
        if (focused === unfocused) problems.push(`no visible focus indicator: ${id}`);
        if (!inView) problems.push(`focused but off screen: ${id}`);
        if (covered) problems.push(`focused but covered by ${by}: ${id}`);
      }
      expect(seen.size, 'Tab reaches the page, not only the skip link').toBeGreaterThan(5);
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }

  for (const [label, state] of [['high contrast', { contrast: true }], ['every panel setting', ALL_ON]] as const) {
    for (const width of [1440, 390]) {
      test(`axe ${route} at ${width} with ${label}`, async ({ page }) => {
        await withPanel(page, state);
        await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(route);
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        const v = r.violations.map((x) => `${x.id}: ${x.help}\n  ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n  ')}`);
        expect(v, v.join('\n')).toEqual([]);
      });
    }
  }

  // /kit/ is the designer's sheet of the graphic language, drawn at 1600 wide, not linked and not indexed.
  if (route !== '/kit/') test(`no sideways scroll on ${route} at 320 with text at 200%`, async ({ page }) => {
    await withPanel(page, { scale: 2 });
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(route);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });

  if (route !== '/kit/') test(`no text is cut off on ${route} at 320 and with text at 200%`, async ({ browser }) => {
    const problems: string[] = [];
    for (const [width, scale] of [[320, 1], [640, 1], [320, 2], [640, 2], [1280, 2], [1440, 2]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await withPanel(page, { scale });
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const cut = await page.evaluate(() => {
        const bad = new Set<string>();
        const vw = document.documentElement.clientWidth;
        const over = document.documentElement.scrollWidth - vw;
        if (over > 0) bad.add(`page scrolls sideways by ${over}px`);
        for (const el of document.querySelectorAll<HTMLElement>('header *, main *, footer *')) {
          if (!el.offsetWidth || el.closest('.sr-only, .skip-link, [aria-hidden="true"], svg, details:not([open])')) continue;
          if (![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) || getComputedStyle(el).visibility === 'hidden') continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const t = range.getBoundingClientRect();
          if (!t.width) continue;
          const name = el.textContent!.trim().slice(0, 30);
          if (t.left < -1 || t.right > vw + 1) bad.add(`off screen: ${name}`);
          for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
            const b = p.getBoundingClientRect();
            if (t.bottom > b.bottom + 3 || t.top < b.top - 3 || t.right > b.right + 3 || t.left < b.left - 3) { bad.add(`cut off by .${p.className}: ${name}`); break; }
          }
        }
        return [...bad];
      });
      problems.push(...cut.map((c) => `${width}px, text ${scale * 100}%: ${c}`));
      await page.close();
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
}
