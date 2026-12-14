/** Every page fits every common width: no sideways scroll, nothing cut off at the edges. */
import { test, expect } from '@playwright/test';

const ROUTES = ['/', '/about/', '/services/', '/surgery/tonsils/', '/guides/snoring/', '/appointment/', '/accessibility/', '/privacy/'];
const WIDTHS = [360, 390, 768, 1024, 1280, 1440, 1920];

for (const route of ROUTES) {
  test(`${route} has no sideways scroll at ${WIDTHS.join(', ')}`, async ({ page }) => {
    const wide: string[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) wide.push(`${width}px: ${over}px too wide`);
    }
    expect(wide, wide.join('\n')).toEqual([]);
  });
}

/** On screens wider than the 1440 drawing, every page keeps one centred 1440 column, the home page as the inner pages. */
for (const route of ROUTES) {
  test(`${route} sections sit in the centred 1440 column at 1920`, async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto(route);
    const off = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const bad: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('main > * > section, main > * > div, main > section')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const left = r.left, right = vw - r.right;
        if (r.width > 1440.5 || Math.abs(left - right) > 1) bad.push(`${el.className || el.tagName}: ${Math.round(r.width)} wide, ${Math.round(left)}/${Math.round(right)}`);
      }
      return bad;
    });
    expect(off, off.join('\n')).toEqual([]);
  });
}
