# Changelog

## Unreleased
- **T67** `feat` Search and AI answers: the sitemap has each page's last text change, `robots.txt` welcomes all crawlers (not `/api/`), a new `/llms.txt` lists the pages for AI assistants, every page carries JSON-LD (clinic, doctor, page, breadcrumbs, FAQ), the home page has its own title, the privacy page says that Cloudflare Web Analytics counts visits, Search Console codes are optional settings (empty now), and www redirects to the main address.
- **T66** `chore` Remove Glaze from the v2 pages: Glaze, Tailwind and React are gone, every page lays out exactly as before, stylesheets are about a third of their size, and the "readable font" setting works on every page again.
- **T64** `feat` v2 section reveal: every section on every page comes in once, its background first and then each element from top to bottom (800ms, 24px).
- **T8** `ux` Finish the Journey design: dropped, v2 replaced the Journey design.
- **T25** `chore` Get full-size photos 04 and 05: dropped, v2 does not use those photos.

## 1.2 (2026-12-14)
- **T63** `chore` v2 accessibility pass and review: axe, keyboard, focus and the accessibility panel pass on every v2 page, the home page and footer sit in the centred column on wide screens, and Amit approved each page against Duet.
- **T57** `feat` Motion for the v2 pages: the hero, header bar, about statement, cards, visit path, credentials timeline, FAQ, map and closing panel move as the Duet motion sheet says (transform and opacity, under 5 seconds, nothing under reduced motion or "stop animations"), tested in Chromium and WebKit.
- **T62** `chore` v2 images and icons: a new test checks on every page at 1440 and 390 that no loaded image is over 200 KB and that every icon is Lucide, one of the ten animal icons or a hidden kit shape.
- **T60** `feat` Appointment page v2: contact buttons in the head, preferred-time pills and the form built to Duet, with every drawn state (focus, errors with a summary, sending, sent, failed) tested against sheet n3w4; it still sends, falls back as before and collects no health data.
- **T61** `ux` Accessibility and privacy pages: both pages are on the inner layout with a generated-image head and no closing panel, keep every part of the statement, and pass the Duet element and pixel tests at 1440 and 390.
- **T56** `ux` Home page v2: the home page is rebuilt in the drawn order (hero, about, treatments, visit path, credentials, parent guides, FAQ, location, closing panel) as section components, and its Duet maps for desktop, phone and the open menu are complete with nothing pending.
- **T59** `ux` About, Treatment areas and topic pages: all 13 pages use the inner layout, the six drawn artboards pass the Duet element and pixel tests, and a new spec covers every topic page and the card links.
- **T58** `ux` Inner page layout: one layout (page head with the doctor or a generated image, rows of a heading and content blocks, closing panel) in `src/templates/v2/Inner.astro`, fed by data, with every drawn block type.
- **T55** `feat` v2 header, footer and corner buttons: header, phone menu, footer and fixed corner buttons on every page, and at page end each button rests in its footer spot; focus is kept clear of the buttons; maps for all 15 page artboards.
- **T54** `feat` Graphic kit components: one geometry table drives Figure, PanelDecor, Orbit and TreatmentCard with the animal icons, and `/kit/` shows the four compositions and passes the Duet tests; the Duet file now uses the kit everywhere.
- **T53** `chore` v2 tokens and type: Rubik replaces Heebo, the v2 colours, radii, shadows and layout sizes are tokens in src/styles/v2/tokens.css, and Verify now runs Playwright tests against the Duet design, axe on every page and the token contrast pairs.
- **T52** `ux` Visit steps get photos: a mom calling with her baby, a city road, a child's exam and a happy mom and son (Pexels, credits in site.config.ts); the step-1 button panel is gone.
- **T51** `ux` Credentials photo: a tall surgery photo sits beside the lists, set as credPhoto in site.config.ts.
- **T50** `ux` More space between sections on every page: both section spacing values went up about 25–30%.
- **T49** `bug` Top bar matches the page colour: mixing with transparent in oklch lost the hue and tinted it pink.
- **T48** `ux` Home about section: the "על המומחה" label is back, a second bio paragraph, text aligned to the top, a still portrait with a simple fade, and no floating name.
- **T47** `ux` New home portrait: the light-shirt photo Amit sent, and the credentials label reads "אודות הרופא".
- **T46** `ux` Parallax and shadow: the hero photo moves more, and the top bar gets a soft shadow once the page scrolls.
- **T45** `ux` Green WhatsApp buttons: WhatsApp-style green (#008069) with white text.
- **T44** `ux` One button style set: every button and button link uses src/lib/button.ts (primary, secondary, ghost, whatsapp), matching the top bar; WhatsApp buttons are white with the green icon.
- **T43** `ux` Warm hero photo: a colourful kids' playroom from Unsplash (Roman Kravtsov, Unsplash License) replaces the operating-room image.
- **T42** `ux` Simpler hero: the label has no dash before the area, the facts card under the buttons is gone, and the hero photo is set in site.config.ts.
- **T41** `ux` Home hero is about the clinic again: label, "אף אוזן גרון לילדים" headline and a clinic paragraph, so it no longer repeats the doctor bio below it.
- **T40** `ux` Header logo in the site colours: the icon in ink and sage, the name in ink and the line in the site grey.
- **T39** `ux` Header logo: Ory's own icon with his name and "אף | אוזן | גרון" set beside it as real text in the site font (Heebo), in the logo's navy and teal.
- **T38** `ux` Remove the extra bio paragraph from the home about section: the intro and the "more about" button remain.
- **T37** `ux` The book button marks the appointment page: sage, like the selected menu link, and underlined in high contrast.
- **T36** `ux` No jump between pages: Heebo is preloaded so text no longer reflows, four unused fonts are gone, and pages crossfade with the header held still (CSS view transitions, off with reduced motion).
- **T35** `ux` One button style in the header: menu links, the book button and the menu toggle are all 48px pills with centred text, like the site's other buttons.
- **T34** `ux` Remove the duplicate appointment menu link: the header's book button covers it; the phone menu keeps it, where that button is hidden.

## 1.1 (2026-12-10)
- **T32** `chore` Remove the old site styles: site CSS cut from 984 to 618 lines, element defaults moved into `@layer base` so Glaze wins without workarounds, `Icon.astro` removed.
- **T33** `chore` Check the whole site after the move: axe 0 violations in 108 runs (18 pages, 1280px and 375px, normal, high contrast and all panel settings), no sideways scroll at 320px with 200% text, no React in any page.
- **T27** `ux` Make Journey a Glaze theme: Journey's colours, fonts, radii and focus ring drive Glaze's tokens in `journey-glaze.css`.
- **T28** `bug` Check Glaze components right to left: the ten components the site uses were already clean; Glaze fixed switch, breadcrumb, pagination, menus and carousel (local Glaze commit, not released).
- **T29** `chore` Rebuild buttons, cards and navigation: Glaze button, badge, card and separator classes, `LinkButton`, and lucide icons.
- **T30** `chore` Rebuild the FAQ and the form: the FAQ is native `<details>` in Glaze's accordion style, and the form uses Glaze Field, Input and NativeSelect.
- **T31** `chore` Move the accessibility panel to Glaze: Glaze-styled buttons, and every setting reaches Glaze through its tokens.
- **T26** `chore` Add React and Glaze to the build: Astro with React and Tailwind 4 renders Glaze 0.6.0 as static HTML, no client JavaScript.
- **T24** `chore` Decide on the AI-made operating-room images: Amit chose to use all images; they fill the home hero, visit steps and location photo.
- **T9** `chore` Shorten the hero heading: only "אף אוזן גרון", no label line.
- **T10** `chore` Update the clinic address: מרכז רפואי רמת אביב, ברודצקי 40, מגדל קניון רמת אביב, קומה 3, with map and Waze.
- **T11** `chore` Update the phone number: 055-2636320 for calls and WhatsApp.
- **T12** `chore` Remove opening hours and reimbursement and insurance: hidden everywhere, the phone takes their place.
- **T13** `chore` Remove the license numbers: both are empty and hidden, with the register link.
- **T14** `feat` About page and doctor details from Ory's CV: masculine Hebrew, with "האני מאמין" and academic sections.
- **T15** `chore` Areas of care from the CV: the ten areas, linked to matching surgery or guide pages.
- **T16** `feat` Add the surgery pages: 7 pages at `/surgery/<slug>/`.
- **T17** `feat` Parent FAQ pages: 4 pages at `/guides/<slug>/` with the fixed closing block.
- **T18** `chore` Use Ory's own photos: 6 WebP photos with Ory's alt texts, no Unsplash left.
- **T19** `ux` Ory's logo in the header: transparent, on a white plate in high contrast.
- **T20** `chore` Fixed medical disclaimer: Ory's text in the footer.
- **T21** `feat` Make the site Hebrew only: no English pages, switch or hreflang; axe reports 0 violations on all 18 pages at 1280px and 375px.
- **T4** `feat` Customize the site for the current clinic: dropped, split into Ory's requests T9–T21.
- **T2** `feat` Show version and build: every page carries `<meta name="generator" content="Doctors template website 1.0 (build N)">`, with name and version from `concept.md` and the build from `git rev-list --count main`. Nothing visible on the clinic's pages.
- **T3** `chore` Choose the layout to finish: Journey is the only layout. Landing, Profile, Family and the showcase switcher were removed; axe reports 0 violations on all 12 pages.
- **T7** `chore` Make the layout count match everywhere: dropped, one layout is left.

## 1.0 (2026-12-10)
- **T1** `chore` Set up the project: done before the move to this layout, with Astro and `npm run check && npm run build` as the check.
