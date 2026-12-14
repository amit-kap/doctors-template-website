#!/usr/bin/env node
/**
 * Prints a Duet node and what is inside it, from tests/duet/v2.json: id, type, name, styles, text.
 *   node scripts/duet-node.mjs <node id> [depth=99] [--no-svg]
 *   node scripts/duet-node.mjs --artboards        lists the artboards and their sections
 */
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync('tests/duet/v2.json', 'utf8'));
const args = process.argv.slice(2);
if (args[0] === '--artboards' || !args[0]) {
  for (const [id, a] of Object.entries(d.artboards)) {
    console.log(`${id} ${a.page} ${a.width} route=${a.route} "${d.nodes[id].name}"`);
    for (const c of d.nodes[id].children) console.log(`   ${c} "${d.nodes[c].name}"`);
  }
  process.exit(0);
}
const [id, depthArg] = args;
const maxDepth = Number(depthArg) || 99;
const noSvg = args.includes('--no-svg');
const go = (nid, depth) => {
  const n = d.nodes[nid];
  if (!n) return console.log(`no node ${nid}`);
  if (n.visible === false) return;
  const pad = '  '.repeat(depth);
  const text = n.type === 'text' ? ` text=${JSON.stringify((n.text || []).map((r) => (r.styles ? `[${r.text}]${JSON.stringify(r.styles)}` : r.text)).join(''))}` : '';
  const asset = n.assetId ? ` asset=tests/duet/assets/${d.assets[n.assetId].file}` : '';
  const icon = n.svg?.match(/data-duet-icon="([^"]+)"/)?.[1];
  const svg = n.type === 'svg' ? (icon ? ` lucide=${icon}` : noSvg ? ' svg=(custom)' : ` svg=${n.svg}`) : '';
  console.log(`${pad}${nid} ${n.type} "${n.name}" ${JSON.stringify(n.styles)}${text}${asset}${svg}`);
  if (depth < maxDepth) for (const c of n.children) go(c, depth + 1);
};
go(id, 0);
