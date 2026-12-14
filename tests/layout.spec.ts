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
