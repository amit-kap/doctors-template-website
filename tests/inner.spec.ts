/**
 * The v2 inner layout on every page that uses it: About, Treatment areas and all topic pages
 * (surgeries and guides), including the ones Duet does not draw. Checks that the layout's parts are
 * there (head, rows, closing panel) with the texts from the content, and that every card links to a page.
 * tests/design.spec.ts proves the drawn pages match Duet; this covers the rest.
 */
import { test, expect, type Page } from '@playwright/test';
import he from '../src/content/he';

const topics = [
  ...he.surgeries.map((t) => ({ path: `/surgery/${t.slug}/`, topic: t, guide: false })),
  ...he.guides.map((t) => ({ path: `/guides/${t.slug}/`, topic: t, guide: true })),
];
const VIEWS = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }];

const shown = (page: Page, key: string) => page.locator(`[data-duet="${key}"]:visible`);

async function expectLayout(page: Page, path: string, headings: string[], title: string, visual: 'doctor' | 'scene') {
  await page.goto(path);
  await expect(shown(page, 'page')).toHaveCount(1);
  await expect(shown(page, 'head')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(shown(page, 'head.title')).toHaveText(title);
  await expect(shown(page, 'head.label')).toHaveCount(1);
  // The head image is the doctor's photo on every width; a generated image shows on desktop only.
  if (visual === 'doctor') {
    await expect(shown(page, 'head.visual.photo')).toHaveCount(1);
    await expect(shown(page, 'head.visual.teal')).toHaveCount(1);
    await expect(shown(page, 'head.visual.dot')).toHaveCount(0);
  }
  await expect(shown(page, 'row.heading')).toHaveText(headings);
  expect(await shown(page, 'row').count()).toBe(headings.length);
  await expect(shown(page, 'row.content')).toHaveCount(headings.length);
  // Closing panel with its three ways to book.
  await expect(shown(page, 'closing.panel')).toHaveCount(1);
  await expect(page.locator('#closing-title')).toBeVisible();
  await expect(shown(page, 'closing.primary')).toHaveCount(1);
  await expect(shown(page, 'closing.call')).toHaveCount(1);
  await expect(shown(page, 'closing.decor.orbit')).toHaveCount(1);
}

for (const v of VIEWS) {
  test.describe(`inner layout at ${v.name}`, () => {
    test.use({ viewport: { width: v.width, height: v.height } });

    test('About: head with the doctor, a row per section, closing panel', async ({ page }) => {
      const d = he.doctor;
      const headings = [he.ui.nav.about, ...d.sections.map((s) => s.title), he.serviceGroups[0].title, he.ui.credentialsTitle, he.ui.positionsTitle, he.ui.membershipsTitle, he.ui.languagesSpoken];
      await expectLayout(page, '/about/', headings, d.fullName, 'doctor');
      await expect(shown(page, 'timeline')).toHaveCount(2);
      await expect(shown(page, 'photos.item')).toHaveCount(3);
    });

    test('Treatment areas: head with a generated image, cards, link lists, closing panel', async ({ page }) => {
      const L = he.topicLabels;
      await expectLayout(page, '/services/', [he.serviceGroups[0].title, L.surgeriesTitle, L.guidesTitle], he.ui.nav.services, 'scene');
      await expect(shown(page, 'card')).toHaveCount(he.services.length);
      await expect(shown(page, 'card.icon')).toHaveCount(he.services.length);
      await expect(shown(page, 'links.row')).toHaveCount(he.surgeries.length + he.guides.length);
      // The generated head image is for desktop; phones show the text alone.
      await expect(shown(page, 'head.visual')).toHaveCount(v.width >= 1024 ? 1 : 0);
    });

    for (const { path, topic, guide } of topics) {
      test(`${path}: head with the doctor, one row per section${topic.faq.length ? ' and the questions' : ''}, closing panel`, async ({ page }) => {
        const L = he.topicLabels;
        const headings = [...topic.sections.map((s) => s.h), ...(topic.faq.length ? [L.faqTitle] : [])];
        await expectLayout(page, path, headings, topic.title, 'doctor');
        await expect(shown(page, 'head.label-text')).toHaveText(guide ? L.guideLabel : L.surgeryLabel);
        await expect(shown(page, 'head.back')).toHaveAttribute('href', /\/services\/$/);
        await expect(shown(page, 'faq.item')).toHaveCount(topic.faq.length);
        // Every question starts closed and one opens at a time, as on the home page (decision 72).
        const open = page.locator('[data-duet="faq.item"][open]');
        await expect(open).toHaveCount(0);
        if (topic.faq.length > 1) {
          for (const i of [0, 1]) {
            await shown(page, 'faq.row').nth(i).click();
            await expect(open).toHaveCount(1);
            await expect(shown(page, 'faq.item').nth(i)).toHaveAttribute('open', '');
          }
        }
        // Guides close with their own question; surgeries with the clinic's standard text.
        await expect(shown(page, 'closing.title')).toHaveText(guide ? he.guidesClosing.title : he.journey.ctaTitle);
      });
    }
  });
}

test('every treatment card with a page links to a page that exists', async ({ page, request }) => {
  await page.goto('/services/');
  const withPage = he.services.filter((s) => s.page);
  const cards = shown(page, 'card');
  await expect(cards).toHaveCount(he.services.length);
  const hrefs = await cards.evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute('href')));
  expect(hrefs.filter(Boolean)).toHaveLength(withPage.length);
  for (const h of hrefs.filter(Boolean) as string[]) {
    const res = await request.get(h);
    expect(res.ok(), `${h} is not a page`).toBe(true);
  }
  // Every service that names a page links to exactly that page.
  for (const s of withPage) expect(hrefs).toContain(`/${s.page}/`);
});

test('every link in the surgery and guide lists reaches its topic page', async ({ page, request }) => {
  await page.goto('/services/');
  const hrefs = await shown(page, 'links.row').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute('href')));
  expect(hrefs.sort()).toEqual(topics.map((t) => t.path).sort());
  for (const h of hrefs as string[]) expect((await request.get(h)).ok(), h).toBe(true);
});
