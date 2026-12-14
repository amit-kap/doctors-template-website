/**
 * Renders a Duet artboard from tests/duet/v2.json as plain HTML in the test browser.
 * This render is the reference every design test measures against: each element carries
 * data-node="<Duet node id>", so its box, styles and pixels can be read like the site's.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, '..', '..');

export interface DuetNode {
  id: string;
  type: 'root' | 'frame' | 'text' | 'image' | 'svg' | 'rectangle';
  name: string;
  parentId: string | null;
  children: string[];
  styles: Record<string, string>;
  visible: boolean;
  text?: { text: string; styles?: Record<string, string> }[];
  svg?: string;
  assetId?: string;
}
export interface Artboard { page: string; route: string | null; width: number }
export interface Design {
  artboards: Record<string, Artboard>;
  assets: Record<string, { file: string; mime: string; width: number; height: number }>;
  nodes: Record<string, DuetNode>;
}

export const design: Design = JSON.parse(readFileSync(join(HERE, 'v2.json'), 'utf8'));

const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const css = (s: Record<string, string>) =>
  Object.entries(s).map(([k, v]) => `${kebab(k)}:${v}`).join(';');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function html(id: string, isRoot = false): string {
  const n = design.nodes[id];
  if (!n || n.visible === false) return '';
  const styles = { ...n.styles };
  if (isRoot) { delete styles.left; delete styles.top; styles.position = 'relative'; }
  const attrs = `data-node="${n.id}" data-type="${n.type}" style="${esc(css(styles))}"`;
  switch (n.type) {
    case 'text':
      return `<div ${attrs}>${(n.text || []).map((r) => (r.styles ? `<span style="${esc(css(r.styles))}">${esc(r.text)}</span>` : esc(r.text))).join('')}</div>`;
    case 'image': {
      const a = n.assetId ? design.assets[n.assetId] : undefined;
      return `<img ${attrs} alt="" src="/assets/${a ? a.file : ''}">`;
    }
    case 'svg':
      return `<div ${attrs}>${n.svg || ''}</div>`;
    default:
      return `<div ${attrs}>${n.children.map((c) => html(c)).join('')}</div>`;
  }
}

const FONT_DIR = join(ROOT, 'node_modules', '@fontsource-variable', 'rubik', 'files');
const BASE_CSS = `
@font-face{font-family:'Rubik';font-weight:300 900;src:url(/fonts/rubik-hebrew-wght-normal.woff2) format('woff2');unicode-range:U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:'Rubik';font-weight:300 900;src:url(/fonts/rubik-latin-wght-normal.woff2) format('woff2')}
*,*::before,*::after{box-sizing:border-box;margin:0}
html,body{margin:0;padding:0}
body{font-family:'Rubik',sans-serif;-webkit-font-smoothing:antialiased}
[data-type=text]{white-space:pre-wrap;overflow-wrap:break-word}
[data-type=svg]>svg{display:block;width:100%;height:100%}
img{display:block}
`;

/** Opens the artboard in the page at its own width. Returns when fonts and images have loaded. */
export async function openReference(page: Page, artboardId: string) {
  const ab = design.artboards[artboardId];
  await page.setViewportSize({ width: ab.width, height: 900 });
  await page.route('http://duet.test/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/') {
      return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${html(artboardId, true)}</body></html>` });
    }
    if (url.pathname.startsWith('/assets/')) return route.fulfill({ path: join(HERE, 'assets', url.pathname.slice(8)) });
    if (url.pathname.startsWith('/fonts/')) return route.fulfill({ path: join(FONT_DIR, url.pathname.slice(7)) });
    return route.fulfill({ status: 404 });
  });
  await page.goto('http://duet.test/');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
  });
}

/** Ids of every node under an artboard, depth first, with their depth. */
export function walk(artboardId: string): { id: string; depth: number; path: string[] }[] {
  const out: { id: string; depth: number; path: string[] }[] = [];
  const go = (id: string, depth: number, path: string[]) => {
    const n = design.nodes[id];
    if (!n || n.visible === false) return;
    out.push({ id, depth, path });
    for (const c of n.children) go(c, depth + 1, [...path, id]);
  };
  go(artboardId, 0, []);
  return out;
}
