# Doctors template website: backlog
What is left to do outside the plan's milestones. Before v1 the milestones in `plan.md` drive the work; a new finding goes in the Inbox and is not worked on before v1 unless it blocks a milestone (develop.md B3). Finished items go to `changelog.md`.

## Inbox
- `prd.md` says three layouts; `README.md` and the code have four (Landing, Profile, Family, Journey). Update the prd once Amit has reviewed them. (Develop flow, 2026-12-03)

## Open items

- [ ] **V1** `feat` Show version and build in the app
  Show "Doctors template website 0.1 (build N)" in the showcase bar and a `<meta name="generator">` tag (not on a clinic's visible pages). The version is `MAJOR.MINOR` from `concept.md` (manifests get `MAJOR.MINOR.0`); the build number is `git rev-list --count main`, computed at build time and never stored (`_process/develop.md` section 3).

## Parked

## Milestones
Before v1 the milestones live in `plan.md` (3: Amit's review, 4: first real clinic, 5: optional CMS).
