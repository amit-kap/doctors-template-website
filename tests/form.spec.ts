/**
 * The appointment form in each state the Duet sheet "Appointment form v2 – States" draws (n3w4, export
 * appointment-v2-form-states.jpg): the real form is driven into the state and its field and message styles
 * are read next to the matching Duet nodes, rendered by tests/duet/render.ts from tests/duet/v2.json.
 * Also: the form sends, falls back as docs/prd.md says, and asks for no health data.
 */
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { design, openReference } from './duet/render';
import he from '../src/content/he';

const A = he.appointment;
const BOX = ['background-color', 'border-top-width', 'border-top-color', 'border-bottom-width', 'border-bottom-color', 'border-top-left-radius', 'box-shadow', 'height'];
/** A message box is as high as its text, which wraps differently in Duet's narrow sheet panel: no height. */
const MSG = [...BOX.filter((p) => p !== 'height'), 'padding-top', 'padding-left'];
const TEXT = ['color', 'font-size', 'font-weight', 'line-height'];
const ICON = ['width', 'height', 'color'];

type Style = Record<string, string>;
const read = (page: Page, sel: string, props: string[]): Promise<Style & { text: string }> =>
  page.evaluate(({ sel, props }) => {
    const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0) as HTMLElement | undefined;
    if (!el) throw new Error(`not on the page: ${sel}`);
    const cs = getComputedStyle(el);
    return { ...Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])), text: (el.innerText ?? '').replace(/\s+/g, ' ').trim() };
  }, { sel, props });

/** Reads Duet node `id` in the reference page and the site element `sel`, and compares the listed properties. */
async function same(ref: Page, site: Page, id: string, sel: string, props: string[], what: string, opts: { text?: boolean } = {}) {
  const want = await read(ref, `[data-node="${id}"]`, props);
  const got = await read(site, sel, props);
  // A border colour matters only where there is a border (the same rule as tests/design.spec.ts).
  const noBorder = (p: string) => /^border-(top|bottom)-color$/.test(p) && want[p.replace('color', 'width')] === '0px' && got[p.replace('color', 'width')] === '0px';
  const diffs = props.filter((p) => !noBorder(p) && want[p] !== got[p]).map((p) => `${p} "${got[p]}", Duet "${want[p]}"`);
  if (opts.text) {
    // A Duet text node holds the label and its red star; the site's star is aria-hidden but still drawn.
    if (want.text !== got.text) diffs.push(`text "${got.text}", Duet "${want.text}"`);
  }
  expect(diffs, `${what}: ${id} "${design.nodes[id].name}" vs ${sel}\n${diffs.join('\n')}`).toEqual([]);
}

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/appointment/');
  await page.evaluate(async () => { await document.fonts.ready; });
}
async function reference(page: Page) {
  const ref = await page.context().newPage();
  await openReference(ref, 'n3w4');
  return ref;
}
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
const fillValid = async (page: Page) => {
  await page.fill('#f-name', 'דנה לוי');
  await page.fill('#f-phone', '050-1234567');
  await page.check('#f-consent');
};

test.describe('form states (Duet n3w4)', () => {
  test('empty: the page shows the form as drawn, one preferred time chosen, no message', async ({ page }) => {
    await open(page);
    await expect(page.locator('[data-summary] > *')).toHaveCount(0);
    await expect(page.locator('[data-result] > *')).toHaveCount(0);
    await expect(page.locator('.err:visible')).toHaveCount(0);
    await expect(page.locator('input[name=preferred]:checked')).toHaveValue(A.preferredOptions[0]);
    await expect(page.locator('#f-service')).toHaveValue(he.services[0].title);
    await expect(page.locator('[data-select-value]')).toHaveText(he.services[0].title);
  });

  test('1 · focus and filled: 2px navy border and a sky ring, a ticked box fills navy', async ({ page }) => {
    await open(page);
    const ref = await reference(page);
    await page.focus('#f-name');
    await page.keyboard.type('דנה לוי');
    await same(ref, page, 'n45h', '#f-name', BOX, 'focused field');
    await same(ref, page, 'n45i', '#f-name', TEXT, 'typed value');
    await same(ref, page, 'n45g', 'label[for=f-name]', TEXT, 'label', { text: true });
    await page.fill('#f-phone', '050-1234567');
    await page.check('#f-consent');
    await blur(page);
    await same(ref, page, 'n45l', '#f-phone', BOX, 'filled field, not focused');
    await same(ref, page, 'n45m', '#f-phone', TEXT, 'typed phone');
    await same(ref, page, 'n45n', '[data-duet="form.hint"]', TEXT, 'hint', { text: true });
    await same(ref, page, 'n45q', '#f-consent', ['width', 'height', 'background-color', 'border-top-left-radius'], 'ticked box');
    await same(ref, page, 'n45r', '[data-duet="form.check-icon"]', ICON, 'tick');
    await same(ref, page, 'n45s', '[data-duet="form.consent-text"]', TEXT, 'consent text', { text: true });
  });

  test('2 · errors after send: a summary on top, a red border and a message with an icon per bad field', async ({ page }) => {
    await open(page);
    const ref = await reference(page);
    await page.fill('#f-phone', '050-12');
    await page.click('button[type=submit]');
    // Focus goes to the first bad field.
    await expect(page.locator('#f-name')).toBeFocused();
    await expect(page.locator('#f-name')).toHaveAttribute('aria-invalid', 'true');
    await same(ref, page, 'n45z', '[data-summary] [data-msg-text]', TEXT, 'summary text', { text: true });
    await same(ref, page, 'n45x', '[data-summary] .msg', MSG, 'summary box');
    await same(ref, page, 'n45y', '[data-summary] .msg-icon', ICON, 'summary icon');
    await blur(page);
    await same(ref, page, 'n462', '#f-name', BOX, 'name field in error');
    await same(ref, page, 'n465', '#f-name-err [data-err-text]', TEXT, 'name message', { text: true });
    await same(ref, page, 'n464', '#f-name-err .err-icon', ICON, 'name message icon');
    await same(ref, page, 'n468', '#f-phone', BOX, 'phone field in error');
    await same(ref, page, 'n469', '#f-phone', TEXT, 'phone value');
    await same(ref, page, 'n46d', '#f-phone-err [data-err-text]', TEXT, 'phone message', { text: true });
    await same(ref, page, 'n46g', '#f-consent', ['width', 'height', 'background-color', 'border-top-width', 'border-top-color', 'border-top-left-radius'], 'consent box in error');
    await same(ref, page, 'n46k', '#f-consent-err [data-err-text]', TEXT, 'consent message', { text: true });
    // Each message is tied to its field, and the page does not rely on colour alone (icon + text).
    for (const id of ['f-name', 'f-phone', 'f-consent']) {
      await expect(page.locator(`#${id}`)).toHaveAttribute('aria-describedby', new RegExp(`${id}-err`));
      await expect(page.locator(`#${id}-err .err-icon`)).toBeVisible();
    }
    // Fixing a field clears its message.
    await page.fill('#f-name', 'דנה');
    await expect(page.locator('#f-name-err')).toBeHidden();
  });

  test('3 · sending, sent: the button greys out and reads "שולח…", then one message replaces it', async ({ page }) => {
    await open(page);
    const ref = await reference(page);
    await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = 'https://forms.test/send'; });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let posted: string | null = null;
    await page.route('https://forms.test/**', async (route) => {
      posted = route.request().postData();
      await gate;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await fillValid(page);
    await page.click('button[type=submit]');
    const button = page.locator('button[type=submit]');
    await expect(button).toBeDisabled();
    await expect(button).toContainText(A.sending);
    await same(ref, page, 'n46p', 'button[type=submit]', BOX, 'sending button');
    await same(ref, page, 'n46q', '[data-submit-label]', TEXT, 'sending label', { text: true });
    release();
    await expect(page.locator('[data-result] .msg.success')).toBeVisible();
    await expect(button).toBeHidden();
    await same(ref, page, 'n46r', '[data-result] .msg.success', MSG, 'success box');
    await same(ref, page, 'n46s', '[data-result] .msg-icon', ICON, 'success icon');
    await same(ref, page, 'n46t', '[data-result] [data-msg-text]', TEXT, 'success text', { text: true });
    expect(posted).toContain('050-1234567');
    await expect(page.locator('[data-result]')).toBeFocused();
  });

  test('3 · failed: a message with a way forward replaces nothing, the button stays and works again', async ({ page }) => {
    await open(page);
    const ref = await reference(page);
    await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = 'https://forms.test/send'; });
    await page.route('https://forms.test/**', (route) => route.fulfill({ status: 500, body: 'no' }));
    await fillValid(page);
    await page.click('button[type=submit]');
    await expect(page.locator('[data-result] .msg.error')).toBeVisible();
    await same(ref, page, 'n46u', '[data-result] .msg.error', MSG, 'failure box');
    await same(ref, page, 'n46v', '[data-result] .msg-icon', ICON, 'failure icon');
    await same(ref, page, 'n46w', '[data-result] [data-msg-text]', TEXT, 'failure text', { text: true });
    await expect(page.locator('button[type=submit]')).toBeEnabled();
    await expect(page.locator('input#f-name')).toHaveValue('דנה לוי'); // nothing the person typed is lost
  });

  test('without a form endpoint the request opens an e-mail draft and says so', async ({ page }) => {
    await open(page);
    await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = ''; });
    await fillValid(page);
    await page.click('button[type=submit]');
    await expect(page.locator('[data-result] [data-msg-text]')).toHaveText(A.openingMail);
  });

  test('a honeypot answer is dropped without a request', async ({ page }) => {
    await open(page);
    let requests = 0;
    await page.route('https://forms.test/**', (route) => { requests++; return route.fulfill({ status: 200, body: '{}' }); });
    await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = 'https://forms.test/send'; });
    await fillValid(page);
    await page.evaluate(() => { (document.getElementById('f-hp') as HTMLInputElement).value = 'bot'; });
    await page.click('button[type=submit]');
    await expect(page.locator('[data-result] .msg.success')).toBeVisible();
    expect(requests).toBe(0);
  });
});

test.describe('axe on the form states: 0 A/AA violations', () => {
  for (const width of [1440, 390]) {
    test(`errors and sent at ${width}`, async ({ page }) => {
      await open(page, width);
      const axe = async (when: string) => {
        // Let the section reveal (T64) finish: axe would read text mid-fade as low contrast.
        // A scroll (focus, error summary) can start a new reveal a frame later, so settle until nothing runs.
        await page.evaluate(async () => {
          for (let i = 0; i < 5; i++) {
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const running = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity);
            if (!running.length) break;
            await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
          }
        });
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        const v = r.violations.map((x) => `${x.id}: ${x.help}\n  ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n  ')}`);
        expect(v, `${when}\n${v.join('\n')}`).toEqual([]);
      };
      await page.focus('#f-name');
      await axe('focus');
      await page.click('button[type=submit]');
      await axe('errors');
      await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = 'https://forms.test/send'; });
      await page.route('https://forms.test/**', (route) => route.fulfill({ status: 200, body: '{}' }));
      await fillValid(page);
      await page.click('button[type=submit]');
      await expect(page.locator('[data-result] .msg.success')).toBeVisible();
      await axe('sent');
    });
  }
});

test.describe('the form collects no health data', () => {
  test('only name, phone, a time of day, a subject from the clinic list and consent', async ({ page }) => {
    await open(page);
    const names = await page.locator('form.form input, form.form select, form.form textarea').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).name).filter(Boolean));
    expect([...new Set(names)].sort()).toEqual(['consent', 'name', 'phone', 'preferred', 'service', 'website_hp']);
    await expect(page.locator('form.form textarea')).toHaveCount(0);
    // Every visible label and legend: none asks for symptoms, a diagnosis, medication or a medical history.
    const labels = await page.locator('form.form label:not(.choice), form.form legend').allInnerTexts();
    expect(labels.join(' | ')).not.toMatch(/תסמינ|אבחנ|תרופ|מחל|היסטוריה רפואית|מידע רפואי|בריאות|symptom|diagnos|medic|health|condition/i);
    // The subject options are the clinic's own treatment areas, plus "other".
    const options = await page.locator('#f-service option').allInnerTexts();
    expect(options).toEqual([...he.services.map((s) => s.title), A.serviceOther]);
    // The page tells people not to write medical details.
    await expect(page.locator('[data-duet="form.notice"]')).toContainText('אין לפרט כאן מידע רפואי');
  });

  test('what is sent holds only those fields', async ({ page }) => {
    await open(page);
    await page.evaluate(() => { document.querySelector<HTMLFormElement>('form.form')!.dataset.endpoint = 'https://forms.test/send'; });
    let body = '';
    await page.route('https://forms.test/**', (route) => { body = route.request().postData() ?? ''; return route.fulfill({ status: 200, body: '{}' }); });
    await fillValid(page);
    await page.click('button[type=submit]');
    await expect(page.locator('[data-result] .msg.success')).toBeVisible();
    const keys = [...body.matchAll(/name="([^"]+)"/g)].map((m) => m[1]).sort();
    expect(keys).toEqual(['consent', 'name', 'phone', 'preferred', 'service']);
  });
});
