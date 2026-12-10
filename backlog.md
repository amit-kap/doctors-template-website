# Backlog

## Inbox
- **T7** `chore` Make the layout count match everywhere
  The brief's acceptance criterion 2 says three layouts and the guide says five, but the code has four.
  Done when: `docs/prd.md` and `docs/guide.md` say four layouts everywhere.

## Open items
- **T2** `feat` Show version and build in showcase
  (was V1) Show "Doctors template website 1.0 (build N)" in the showcase bar and in a `<meta name="generator">` tag, never on a clinic's visible pages.
  Done when: the showcase bar shows the version from `concept.md` and the build from `git rev-list --count main`.

### M2 One finished site
Goal: One layout is chosen, finished with all its content, and live.
- **T3** `chore` Choose the layout to finish
  The four layouts are built: Landing, Profile, Family and Journey. One of them is finished first.
  Done when: Amit's choice is written in `docs/prd.md`.
  Question: Which layout do you choose: Landing, Profile, Family or Journey?
- **T4** `feat` Finish the chosen layout with content
  Every page of the chosen layout gets its final content and photos, in Hebrew and in English.
  Done when: no demo value or placeholder photo is left and `npm run check:launch` passes.
- **T5** `chore` Deploy the finished site
  Put the finished site live.
  Done when: the site opens on its own address in both languages.
  Question: On which address does it go live?

## Parked
- **T6** `feat` Add a user-friendly CMS
  (was M5) A very user-friendly way to edit the site's content without touching files. To think about after the site is live.
  Done when: a text change made in the CMS shows on the live site in both languages.
