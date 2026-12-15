/** Every text colour of the v2 tokens on every surface it is used on meets WCAG AA. */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/v2/tokens.css', 'utf8');
const tok = (name: string) => {
  const m = css.match(new RegExp(`--v2-${name}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`token --v2-${name} not found`);
  return m[1];
};
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(tok(a)), lum(tok(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** [text, surface, minimum]: 4.5 for text, 3 for large text, borders and icons. */
const PAIRS: [string, string, number][] = [
  ...['cream', 'white', 'sky-tint', 'peach', 'mint', 'lilac'].flatMap((s) => [
    ['navy', s, 4.5], ['body', s, 4.5], ['muted', s, 4.5], ['link', s, 4.5],
  ] as [string, string, number][]),
  ['white', 'navy', 4.5], ['error', 'white', 4.5], ['error', 'cream', 4.5],
  ['field-border', 'white', 3],
];

for (const [fg, bg, min] of PAIRS) {
  test(`contrast ${fg} on ${bg} ≥ ${min}`, () => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(min);
  });
}

// Decision 38 (#38): the client chose the WhatsApp brand green knowingly. White and cream text on it is below AA, so
// it is not in PAIRS above; instead this pins the one accepted exception exactly. A different green, or a worse
// ratio than the accepted 1.97:1 (white) / ~1.8:1 (cream), fails here until the decision is revisited.
test('whatsapp green is the one accepted contrast exception (#38)', () => {
  expect(tok('whatsapp').toUpperCase()).toBe('#25D467');
  expect(ratio('white', 'whatsapp')).toBeGreaterThanOrEqual(1.95);
  expect(ratio('white', 'whatsapp')).toBeLessThan(4.5);
  expect(ratio('cream', 'whatsapp')).toBeGreaterThanOrEqual(1.75);
});
