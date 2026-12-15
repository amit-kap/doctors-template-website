/** axe-core on every built page at desktop, tablet and phone width: 0 WCAG A/AA violations. */
import { test, expect } from '@playwright/test';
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

const WHATSAPP_GREEN = '#25d467';
const ROUTES = routes();
const WIDTHS = [1440, 1024, 390];

test('the build has pages to check', () => expect(ROUTES.length).toBeGreaterThan(5));

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    test(`axe ${route} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width >= 1000 ? 900 : 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      // Decision 38 (#38): the client chose the WhatsApp brand green #25D467 knowingly, so white/cream text on it fails
      // color-contrast. The exception is the narrowest one: rule color-contrast only, and only nodes axe measured on
      // exactly that background. Any other rule, or color-contrast on any other background, still fails.
      const isWhatsApp = (rule: string, n: { any: { data?: { bgColor?: string } }[] }) =>
        rule === 'color-contrast' && n.any.length > 0 && n.any.every((c) => c.data?.bgColor?.toLowerCase() === WHATSAPP_GREEN);
      const v = r.violations
        .map((x) => ({ ...x, nodes: x.nodes.filter((n) => !isWhatsApp(x.id, n as never)) }))
        .filter((x) => x.nodes.length)
        .map((x) => `${x.id} (${x.impact}): ${x.help}\n  ${x.nodes.map((n) => n.target.join(' ')).join('\n  ')}`);
      expect(v, v.join('\n')).toEqual([]);
    });
  }
}
