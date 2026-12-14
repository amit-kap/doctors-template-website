/**
 * Links Duet nodes to site elements. One file per artboard: tests/duet/map/<artboard id>.json
 *
 * {
 *   "nodes":   { "<node id>": "<key>" },          site element: [data-duet="<key>"]; "<key>#3" is the 3rd such element (from 1)
 *   "skip":    { "<node id>": "<why, 10+ chars>" }, node and its subtree are not checked
 *   "ignore":  { "<node id>": "<why>" },          this node alone is not required (sheet chrome); its children still are
 *   "pending": ["<node id>"],                       subtree not built yet; must be empty when M6 ends
 *   "sections": ["<node id>"],                      pixel-checked parts and position reference; default: the artboard's children
 *   "hideInVisual": ["<node id>"],                  hidden in both pictures (fixed corner buttons)
 *   "visual":  { "<section node id>": { "max": 0.05, "why": "..." } }  allowed pixel mismatch, default DEFAULT_VISUAL_MAX
 *   "tolerance": { "<node id>": { "px": 8, "why": "..." } }           size and position tolerance, default 3px
 * }
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, design, type DuetNode } from './render';

export interface ArtboardMap {
  nodes: Record<string, string>;
  skip?: Record<string, string>;
  ignore?: Record<string, string>;
  sections?: string[];
  pending?: string[];
  hideInVisual?: string[];
  visual?: Record<string, { max: number; why: string }>;
  tolerance?: Record<string, { px: number; why: string }>;
}

export const DEFAULT_VISUAL_MAX = 0.03;
export const DEFAULT_TOL = 3;

export const mapPath = (artboardId: string) => join(ROOT, 'tests', 'duet', 'map', `${artboardId}.json`);
export function loadMap(artboardId: string): ArtboardMap | null {
  const p = mapPath(artboardId);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

/** Style keys that make a frame visible on its own; a frame with none of them is pure layout. */
const VISUAL_KEYS = ['background', 'backgroundColor', 'backgroundImage', 'border', 'borderTop', 'borderBottom', 'borderLeft', 'borderRight', 'borderInlineStart', 'borderInlineEnd', 'borderBlockStart', 'borderBlockEnd', 'boxShadow', 'outline'];
export const isLayoutOnly = (n: DuetNode) => n.type === 'frame' && !VISUAL_KEYS.some((k) => k in n.styles);

/** Selector for a map key: "card#3" → the 3rd [data-duet="card"]. */
export function keySelector(key: string): { css: string; nth: number } {
  const [k, n] = key.split('#');
  return { css: `[data-duet="${k}"]`, nth: n ? Number(n) - 1 : 0 };
}

/** Is this node inside (or equal to) a skipped or pending subtree? */
export function excluded(map: ArtboardMap, id: string): 'skip' | 'pending' | null {
  let cur: string | null = id;
  while (cur) {
    if (map.skip && cur in map.skip) return 'skip';
    if (map.pending?.includes(cur)) return 'pending';
    cur = design.nodes[cur]?.parentId ?? null;
  }
  return null;
}
