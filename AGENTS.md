# Doctors template website: rules for agents

Verify: `npm run check && npm run build`
A white-label site for doctors' private clinics in Israel: Hebrew first (RTL), English second, built to Israeli accessibility law. Follows `~/Personal/Projects/_process/develop.md`. `prd.md` says what the site must do.

## Hard rules
1. Every page keeps 0 axe-core WCAG A/AA violations, in every layout and both languages (prd acceptance criterion 2).
2. Every text lives in `src/content/he.ts` and `src/content/en.ts`; clinic data in `src/site.config.ts`. Nothing hard-coded in templates.
3. CSS uses logical properties, so RTL and LTR both work.
4. The form never collects health data.
5. A behaviour change updates `prd.md` in the same change; a technical choice goes in `decisions.md`.
6. A milestone is done only after it was run and seen to work.

## Verify
1. `npm run check` (Astro type check).
2. `npm run build`.
3. axe on every page; `npm run check:launch` before any real clinic goes live (it fails while demo values remain).

## Commands
| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:4321 |
| `npm run build` | Static build to `dist/` |
| `npm run check` | Astro check |
| `npm run check:launch` | Pre-launch checker |
| `npm run deploy` | Build for GitHub Pages and publish with `gh-pages` |
