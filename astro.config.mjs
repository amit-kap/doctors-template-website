import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { defineConfig } from 'astro/config';
import { site } from './src/site.config.ts';

/** "<name> <version> (build N)" for <meta name="generator">: name and version from concept.md, build = commits on main. */
function generator() {
  const read = (key) => {
    try { return readFileSync('concept.md', 'utf8').match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim() ?? ''; } catch { return ''; }
  };
  let build = '';
  try { build = execSync('git rev-list --count main', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  const name = read('name');
  const version = read('version');
  return name && version ? `${name} ${version}${build ? ` (build ${build})` : ''}` : '';
}

export default defineConfig({
  site: process.env.SITE_URL || site.url,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  vite: { define: { __GENERATOR__: JSON.stringify(generator()) } },
});
