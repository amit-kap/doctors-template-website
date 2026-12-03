# Doctors template website: rules for agents

Verify: `npm run check && npm run build`
A white-label site for doctors' private clinics in Israel: Hebrew first (RTL), English second, built to Israeli accessibility law. It follows the Projects develop flow (`~/Personal/Projects/_process/develop.md`) as a product in the build phase.

## Start of every session
1. Read this file, the header of `concept.md`, and `plan.md` (milestones and status). `prd.md` says what the site must do.
2. If `backlog.md` has Inbox lines, propose where each goes. Before v1 they wait unless they block a milestone.
3. Never read `changelog.md` or `decisions.md` whole. Search them for what you need.

## End of every session
1. Update the header of `concept.md`: `next`, `open`, `updated`.
2. Tick a milestone in `plan.md` only after it was run and seen to work.

## Hard rules
1. Every page keeps 0 axe-core WCAG A/AA violations, in every layout and both languages (prd acceptance criterion 2).
2. Every text lives in `src/content/he.ts` and `src/content/en.ts`; clinic data in `src/site.config.ts`. Nothing hard-coded in templates.
3. CSS uses logical properties, so RTL and LTR both work.
4. The form never collects health data.
5. A behaviour change updates `prd.md` in the same change; a technical choice goes in `decisions.md`.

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
