#!/usr/bin/env node
/**
 * Copies the v2 design out of the Duet file into tests/duet/, so the design tests run without Duet.
 *   node scripts/duet-sync.mjs [path/to/file.duet]
 * Writes tests/duet/v2.json (the artboards below, with every node's styles and text)
 * and tests/duet/assets/ (only the images those artboards use).
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const DUET = process.argv[2] || join(homedir(), 'Documents/Duet/Dr Ory Madgar – Home.duet');
const OUT = 'tests/duet';

/** The artboards the site is tested against: id → route and viewport. */
export const ARTBOARDS = {
  n21v: { page: 'home', route: '/', width: 1440 },
  n3e0: { page: 'home', route: '/', width: 390 },
  n3p7: { page: 'menu-open', route: '/', width: 390 },
  n472: { page: 'about', route: '/about/', width: 1440 },
  n473: { page: 'about', route: '/about/', width: 390 },
  n474: { page: 'services', route: '/services/', width: 1440 },
  n475: { page: 'services', route: '/services/', width: 390 },
  n2ze: { page: 'topic', route: '/surgery/tonsils/', width: 1440 },
  n3p6: { page: 'topic', route: '/surgery/tonsils/', width: 390 },
  n3w2: { page: 'appointment', route: '/appointment/', width: 1440 },
  n3w3: { page: 'appointment', route: '/appointment/', width: 390 },
  n5zh: { page: 'accessibility', route: '/accessibility/', width: 1440 },
  n5zj: { page: 'accessibility', route: '/accessibility/', width: 390 },
  n5zi: { page: 'privacy', route: '/privacy/', width: 1440 },
  n5zk: { page: 'privacy', route: '/privacy/', width: 390 },
  n3w4: { page: 'form-states', route: null, width: 1600 },
  n6lg: { page: 'graphic-language', route: '/kit/', width: 1600 },
  n2dw: { page: 'motion', route: null, width: 1600 },
};

const doc = JSON.parse(readFileSync(join(DUET, 'document.json'), 'utf8'));
const nodes = {};
const assets = new Set();
const walk = (id) => {
  const n = doc.nodes[id];
  const { locked, ...keep } = n;
  nodes[id] = keep;
  if (n.assetId) assets.add(n.assetId);
  for (const c of n.children || []) walk(c);
};
for (const id of Object.keys(ARTBOARDS)) walk(id);

rmSync(join(OUT, 'assets'), { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
const assetMap = {};
for (const a of assets) {
  const meta = doc.assets[a];
  copyFileSync(join(DUET, 'assets', meta.file), join(OUT, 'assets', meta.file));
  assetMap[a] = meta;
}
writeFileSync(
  join(OUT, 'v2.json'),
  JSON.stringify({ source: 'Dr Ory Madgar – Home.duet, page v2', synced: new Date().toISOString().slice(0, 10), artboards: ARTBOARDS, assets: assetMap, nodes }, null, 0),
);
console.log(`v2.json: ${Object.keys(ARTBOARDS).length} artboards, ${Object.keys(nodes).length} nodes, ${assets.size} assets`);
