# Changelog

## Unreleased
- **T4** `feat` Customize the site for the current clinic: dropped, split into Ory's requests T9–T21.
- **T2** `feat` Show version and build: every page carries `<meta name="generator" content="Doctors template website 1.0 (build N)">`, with name and version from `concept.md` and the build from `git rev-list --count main`. Nothing visible on the clinic's pages.
- **T3** `chore` Choose the layout to finish: Journey is the only layout. Landing, Profile, Family and the showcase switcher were removed; axe reports 0 violations on all 12 pages.
- **T7** `chore` Make the layout count match everywhere: dropped, one layout is left.

## 1.0 (2026-12-10)
- **T1** `chore` Set up the project: done before the move to this layout, with Astro and `npm run check && npm run build` as the check.
