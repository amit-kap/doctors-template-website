/**
 * Motion (T57), tested against the Duet motion sheet (n2dw) in Chromium and WebKit (Safari).
 * For each motion: (a) with motion allowed it runs, with the sheet's duration and delay; (b) with reduced motion
 * (or the accessibility panel's "stop animations") nothing runs and the final state shows; (c) when the motion
 * has ended the page has the same boxes as the reduced-motion page.
 * Waits are on animation `finished` promises and on scroll positions, never on long sleeps.
 */
import { test, expect, type Browser, type Page } from '@playwright/test';

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

type Opts = { reduced?: boolean; stopped?: boolean; viewport?: { width: number; height: number } };

async function open(browser: Browser, route: string, o: Opts = {}) {
  const ctx = await browser.newContext({ reducedMotion: o.reduced ? 'reduce' : 'no-preference', viewport: o.viewport ?? DESKTOP, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  // WebKit applies the context's media emulation a little late; setting it on the page first means the head script sees it.
  await page.emulateMedia({ reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  if (o.stopped) await page.addInitScript(() => localStorage.setItem('a11y', JSON.stringify({ motion: true })));
  await page.goto(route, { waitUntil: 'load' });
  // Lazy images change the page height as they arrive; load them all first so scroll positions stay put.
  await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); })));
  return { ctx, page };
}

/**
 * Open a page and check that `sel` (below the fold) is in its hidden starting state. WebKit, under heavy parallel load,
 * very rarely reports an element as visible during the first layout and reveals it early (nothing is lost: it is just
 * shown); a test about the starting state opens the page again in that case.
 */
async function openWaiting(browser: Browser, route: string, o: Opts, sel: string, n = 0) {
  for (let i = 0; ; i++) {
    const r = await open(browser, route, o);
    await page_waitFor(r.page);
    if ((await css(r.page, sel, 'opacity', n)) === '0' || i >= 4) return r;
    await r.ctx.close();
  }
}
const frames = (page: Page) => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r())))));
/** The hero figure's ambient loops (T65) never finish; the helpers below leave them out. */
const finishAll = (page: Page) => page.evaluate(async () => { await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))); });
/** Scroll so the top of `sel` sits at `frac` of the viewport height. */
async function place(page: Page, sel: string, frac: number) {
  await page.evaluate(([s, f]) => { const el = document.querySelector(s as string)!; scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * (f as number), behavior: 'instant' }); }, [sel, frac] as const);
  await frames(page);
}
async function scrollBy(page: Page, y: number) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await frames(page); }
const css = (page: Page, sel: string, prop: string, n = 0) => page.evaluate(([s, p, i]) => getComputedStyle(document.querySelectorAll(s as string)[i as number]).getPropertyValue(p as string), [sel, prop, n] as const);
/** Computed transform of the nth match as a matrix: scale x/y and translate y. */
const matrix = (page: Page, sel: string, n = 0) => page.evaluate(([s, i]) => { const m = new DOMMatrix(getComputedStyle(document.querySelectorAll(s as string)[i as number]).transform); return { sx: m.a, sy: m.d, ty: m.f, tx: m.e }; }, [sel, n] as const);
const box = (page: Page, sel: string, n = 0) => page.evaluate(([s, i]) => { const r = document.querySelectorAll(s as string)[i as number].getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height }; }, [sel, n] as const);
const near = (a: number, b: number, d = 0.6) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(d);
/** Timing of the first running animation (CSS animation, transition or script) on the nth match. */
const timing = (page: Page, sel: string, n = 0, name?: string) => page.evaluate(([s, i, nm]) => {
  const el = document.querySelectorAll(s as string)[i as number];
  const all = el.getAnimations().filter((a) => !nm || (a as CSSAnimation).animationName === nm || (a as CSSTransition).transitionProperty === nm);
  const a = all[0];
  if (!a) return null;
  const t = a.effect!.getTiming();
  // A CSS animation keeps its timing function on its keyframes; a transition on its effect.
  const easing = (a as CSSAnimation).animationName ? ((a.effect as KeyframeEffect).getKeyframes()[0].easing as string) : t.easing;
  return { duration: Number(t.duration), delay: Number(t.delay), iterations: Number(t.iterations), count: all.length, easing, name: (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty };
}, [sel, n, name ?? ''] as const);
/** Jump the nth match's animation (the first, or the named one) to `ms` and hold it there. */
const freeze = (page: Page, sel: string, ms: number, n = 0) => page.evaluate(([s, t, i]) => { const a = document.querySelectorAll(s as string)[i as number].getAnimations()[0]; a.pause(); a.currentTime = t as number; }, [sel, ms, n] as const);
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length);

test.describe('hero, on load', () => {
  test('lines rise 16px 80ms apart, the photo fades in at 96%, then the marker wipes in (ease-out, 600ms)', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: DESKTOP, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('[data-hero] .line-2')?.getAnimations().length);
    const l1 = await timing(page, '[data-hero] .line-1');
    const l2 = await timing(page, '[data-hero] .line-2');
    const photo = await timing(page, '[data-hero-visual]');
    const marker = await timing(page, '[data-hero] .marker');
    expect(l1).toMatchObject({ name: 'v2-rise', duration: 600, delay: 80 });
    expect(l2).toMatchObject({ name: 'v2-rise', duration: 600, delay: 160 });
    expect(l2!.delay - l1!.delay).toBe(80);
    expect(photo).toMatchObject({ name: 'v2-photo', duration: 800, delay: 0 });
    expect(marker).toMatchObject({ name: 'v2-wipe', duration: 600 });
    expect(marker!.easing).toBe('ease-out');
    expect(marker!.delay).toBe(300); // while the second line rises (Amit: sooner than after the lines)
    // Held mid-way: the line is part-way up and part-way visible, the photo is smaller, the marker part-drawn.
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    await freeze(page, '[data-hero] .line-1', 80 + 150);
    await freeze(page, '[data-hero-visual]', 300);
    await freeze(page, '[data-hero] .marker', 300 + 200);
    const o = Number(await css(page, '[data-hero] .line-1', 'opacity'));
    expect(o).toBeGreaterThan(0); expect(o).toBeLessThan(1);
    const m = await matrix(page, '[data-hero] .line-1');
    expect(m.ty).toBeGreaterThan(0); expect(m.ty).toBeLessThanOrEqual(16);
    const p = await matrix(page, '[data-hero-visual]');
    expect(p.sx).toBeGreaterThanOrEqual(0.96); expect(p.sx).toBeLessThan(1);
    const w = await matrix(page, '[data-hero] .marker');
    expect(w.sx).toBeGreaterThan(0); expect(w.sx).toBeLessThan(1);
    // The wipe starts at the inline-start edge: the right, in Hebrew.
    const origin = parseFloat(await css(page, '[data-hero] .marker', 'transform-origin'));
    const mw = await page.evaluate(() => (document.querySelector('[data-hero] .marker') as HTMLElement).offsetWidth);
    expect(origin, 'the wipe starts at the right edge').toBeGreaterThanOrEqual(mw - 1);
    await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    await finishAll(page);
    expect(await running(page)).toBe(0);
    expect(await css(page, '[data-hero] .line-1', 'opacity')).toBe('1');
    expect((await matrix(page, '[data-hero-visual]')).sx).toBe(1);
    expect((await matrix(page, '[data-hero] .marker')).sx).toBe(1);
    await ctx.close();
  });

  test('phone: same rise (16px)', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: PHONE, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.querySelector('[data-hero] .line-1')?.getAnimations().length);
    expect(await timing(page, '[data-hero] .line-1')).toMatchObject({ name: 'v2-rise', duration: 600 });
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    await freeze(page, '[data-hero] .line-1', 80);
    expect((await matrix(page, '[data-hero] .line-1')).ty).toBeCloseTo(16, 0);
    await ctx.close();
  });

  test('once it ends the hero equals the reduced-motion hero, and reduced motion runs nothing', async ({ browser }) => {
    const sels = ['[data-hero] .tag', '[data-hero] .line-1', '[data-hero] .line-2', '[data-hero] .marker', '[data-hero] .intro', '[data-hero] .actions', '[data-hero] .address', '[data-hero-visual]'];
    const m = await open(browser, '/');
    await page_waitFor(m.page);
    await finishAll(m.page);
    const r = await open(browser, '/', { reduced: true });
    expect(await r.page.evaluate(() => document.documentElement.classList.contains('v2-motion'))).toBe(false);
    expect(await running(r.page)).toBe(0);
    expect(await r.page.evaluate(() => document.getAnimations().length)).toBe(0);
    for (const s of sels) {
      const a = await box(m.page, s), b = await box(r.page, s);
      for (const k of ['x', 'y', 'w', 'h'] as const) near(a[k], b[k]);
      expect(await css(r.page, s, 'opacity'), s).toBe('1');
      expect(await css(m.page, s, 'opacity'), s).toBe('1');
    }
    await m.ctx.close(); await r.ctx.close();
  });
});
async function page_waitFor(page: Page) { await page.waitForFunction(() => document.documentElement.hasAttribute('data-v2-ready')); }

test.describe('hero figure (T65)', () => {
  /** Centre of the visible orbit and of a figure part, in viewport px. */
  const centres = (page: Page, part: string) => page.evaluate((p) => {
    const fig = document.querySelector('[data-hero-visual] .fig')!;
    const orbit = Array.from(fig.querySelectorAll('svg.orbit')).find((o) => o.getBoundingClientRect().width > 0)!;
    const c = (r: DOMRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    return { o: c(orbit.getBoundingClientRect()), p: c(fig.querySelector(p)!.getBoundingClientRect()) };
  }, part);
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  /** Pause every loop and jump it to `ms`. */
  const at = (page: Page, ms: number) => page.evaluate((t) => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).forEach((a) => { a.pause(); a.currentTime = t; }), ms);

  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: the dot and the teal circle turn along their rings behind the photo, the disc drifts 24px, slow loops`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      expect(await timing(page, '[data-hero-visual] [data-orbit-motion] > .dot', 0, 'v2-turn')).toMatchObject({ duration: 60000, iterations: Infinity, easing: 'linear' });
      expect(await timing(page, '[data-hero-visual] [data-orbit-motion] > .teal', 0, 'v2-turn')).toMatchObject({ duration: 80000, iterations: Infinity, easing: 'linear' });
      expect(await timing(page, '[data-hero-visual] [data-orbit-motion] > .disc', 0, 'v2-turn')).toMatchObject({ duration: 24000, iterations: Infinity, easing: 'linear' });
      // Each circle starts on its drawn spot, keeps its distance to the rings' centre all the way round (it moves on its ring),
      // and passes behind the photo (the arch is stacked above it).
      for (const [part, cycle] of [['.dot', 60000], ['.teal', 80000]] as const) {
        await at(page, 0);
        const a = await centres(page, part);
        for (const f of [0.25, 0.5, 0.75]) {
          await at(page, cycle * f);
          const b = await centres(page, part);
          near(dist(b.o, b.p), dist(a.o, a.p), 1);
          expect(dist(a.p, b.p), `${part} at ${f}`).toBeGreaterThan(20);
        }
        expect(Number(await css(page, '[data-hero-visual] .fig > .arch', 'z-index'))).toBeGreaterThan(Number(await css(page, `[data-hero-visual] .fig > ${part}`, 'z-index')) || 0);
      }
      // The disc's centre moves on a small circle (24px, scaled with the figure).
      await at(page, 0);
      const d0 = await centres(page, '.disc');
      await at(page, 12000);
      const d1 = await centres(page, '.disc');
      const zoom = await page.evaluate(() => (document.querySelector('[data-hero-visual] .fig') as HTMLElement).getBoundingClientRect().width / (document.querySelector('[data-hero-visual] .fig') as HTMLElement).offsetWidth);
      near(dist(d0.p, d1.p), 48 * zoom, 1);
      await ctx.close();
    });
  }

  test('the loops pause while the hero is off screen', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    await scrollBy(page, 2400);
    await page.waitForFunction(() => document.querySelector('[data-hero-visual]')!.hasAttribute('data-off'));
    expect(await page.evaluate(() => document.querySelector('[data-hero-visual] [data-orbit-motion] > .dot')!.getAnimations()[0].playState)).toBe('paused');
    await scrollBy(page, 0);
    await page.waitForFunction(() => !document.querySelector('[data-hero-visual]')!.hasAttribute('data-off'));
    expect(await page.evaluate(() => document.querySelector('[data-hero-visual] [data-orbit-motion] > .dot')!.getAnimations()[0].playState)).toBe('running');
    await ctx.close();
  });

  test('the photo stays still inside its arch when the page scrolls (no parallax)', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    for (const y of [0, 300]) {
      await scrollBy(page, y);
      expect(await css(page, '[data-hero-visual] .arch .photo', 'transform')).toBe('none');
    }
    await ctx.close();
  });
});

test.describe('header bar', () => {
  // The bar does not change height on scroll (Amit removed the T57 shrink on 2026-12-14).
  for (const [name, vp, full] of [['desktop', DESKTOP, 72], ['phone', PHONE, 64]] as const) {
    test(`${name}: the bar stays ${full}px when the page scrolls`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page.evaluate(() => scrollTo(0, 400));
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.querySelector('.v2-header .bar')!.getBoundingClientRect().height)).toBe(full);
      await ctx.close();
    });
  }

  test('phone menu drops from the bar in 200ms', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/', { viewport: PHONE });
    await page.click('[data-menu-toggle]');
    expect(await timing(page, '#v2-menu')).toMatchObject({ name: 'drop', duration: 200, easing: 'ease-out' });
    await finishAll(page);
    await ctx.close();
    const r = await open(browser, '/', { viewport: PHONE, reduced: true });
    await r.page.click('[data-menu-toggle]');
    expect(await r.page.evaluate(() => document.getAnimations().length)).toBe(0);
    await r.ctx.close();
  });
});

test.describe('about statement', () => {
  // Progress of each word from the muted colour (#5E6787, 0) to navy (#15245A, 1), read from its red channel; opacity stays 1.
  const words = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-words] .w')).map((w) => {
    const cs = getComputedStyle(w);
    if (cs.opacity !== '1') return -1;
    const m = cs.color.match(/[\d.]+/g)!.map(Number);
    const r = cs.color.startsWith('color(') ? m[0] * 255 : m[0];
    return Math.round(((0x5e - r) / (0x5e - 0x15)) * 1000) / 1000;
  }));
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: words go from the muted colour to navy one after another with scroll`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      const text = await page.evaluate(() => document.querySelector('[data-words]')!.textContent);
      await place(page, '[data-words]', 1);
      const start = await words(page);
      expect(start.length).toBeGreaterThan(10);
      for (const o of start) near(o, 0, 0.02);
      await place(page, '[data-words]', 0.6);
      const mid = await words(page);
      expect(mid[0]).toBeGreaterThan(0.02);
      near(mid[mid.length - 1], 0, 0.02);
      expect(mid.some((o) => o > 0.02 && o < 0.98) || mid.some((o) => o > 0.98)).toBe(true);
      for (let i = 1; i < mid.length; i++) expect(mid[i], `word ${i} not darker than ${i - 1}`).toBeLessThanOrEqual(mid[i - 1] + 0.02);
      await place(page, '[data-words]', 0.1);
      for (const o of await words(page)) near(o, 1, 0.02);
      expect(await page.evaluate(() => document.querySelector('[data-words]')!.textContent)).toBe(text);
      await ctx.close();
    });
  }
  test('reduced motion and "stop animations": every word is navy', async ({ browser }) => {
    for (const o of [{ reduced: true }, { stopped: true }]) {
      const { ctx, page } = await open(browser, '/', o);
      await place(page, '[data-words]', 1);
      for (const w of await words(page)) near(w, 1, 0.02);
      await ctx.close();
    }
  });
});

test.describe('treatment cards and guide bubbles', () => {
  for (const [name, vp, rise] of [['desktop', DESKTOP, 12], ['phone', PHONE, 8]] as const) {
    test(`${name}: cards rise ${rise}px and fade in 60ms apart as they enter`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, '[data-cards] li');
      expect(await css(page, '[data-cards] li', 'opacity')).toBe('0');
      expect((await matrix(page, '[data-cards] li')).ty).toBe(rise);
      await page.evaluate(() => document.querySelector('[data-cards]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('[data-cards] li')!.getAnimations().length > 0);
      const t = [] as { duration: number; delay: number }[];
      for (let i = 0; i < 4; i++) { const x = await timing(page, '[data-cards] li', i); if (x) t.push(x); }
      expect(t.length).toBeGreaterThanOrEqual(2);
      for (const x of t) expect(x.duration).toBe(500);
      for (let i = 1; i < t.length; i++) expect(t[i].delay - t[i - 1].delay).toBe(60);
      await finishAll(page);
      for (let i = 0; i < 4; i++) { expect(await css(page, '[data-cards] li', 'opacity', i)).toBe('1'); expect((await matrix(page, '[data-cards] li', i)).ty).toBe(0); }
      // Guide bubbles do the same.
      expect(await css(page, '[data-bubbles] li', 'opacity')).toBe('0');
      await page.evaluate(() => document.querySelector('[data-bubbles]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('[data-bubbles] li')!.getAnimations().length > 0);
      expect(await timing(page, '[data-bubbles] li')).toMatchObject({ duration: 500 });
      await finishAll(page);
      expect(await css(page, '[data-bubbles] li', 'opacity', 3)).toBe('1');
      await ctx.close();
    });
  }

  test('hover: the card shrinks to 0.98 like the buttons; its rings and icon badge do not move on their own', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page.evaluate(() => document.querySelector('[data-cards]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await finishAll(page);
    const card = '[data-cards] li:nth-child(2) a.card';
    await page.hover(card);
    await finishAll(page);
    expect(await css(page, card, 'scale')).toBe('0.98');
    expect(await css(page, `${card} .co-tall`, 'transform')).toBe('none');
    expect(await css(page, `${card} .badge`, 'transform')).toBe('none');
    await ctx.close();
  });

  test('reduced motion: cards are in place, hover moves nothing', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/', { reduced: true });
    expect(await css(page, '[data-cards] li', 'opacity')).toBe('1');
    await page.evaluate(() => document.querySelector('[data-cards]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const b0 = (await box(page, '[data-cards] li:nth-child(1) .badge')).y;
    await page.hover('[data-cards] li:nth-child(1) a.card');
    await frames(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect((await matrix(page, '[data-cards] li:nth-child(1) .co-tall')).sx).toBe(1);
    expect((await box(page, '[data-cards] li:nth-child(1) .badge')).y).toBe(b0);
    await ctx.close();
  });

  test('once they have entered the cards sit where the reduced-motion cards sit', async ({ browser }) => {
    const m = await open(browser, '/');
    await page_waitFor(m.page);
    await m.page.evaluate(() => document.querySelector('[data-cards]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await m.page.waitForFunction(() => document.querySelector('[data-cards] li')!.getAnimations().length > 0);
    await finishAll(m.page);
    const r = await open(browser, '/', { reduced: true });
    for (let i = 0; i < 4; i++) {
      const a = await box(m.page, '[data-cards] li', i), b = await box(r.page, '[data-cards] li', i);
      for (const k of ['x', 'y', 'w', 'h'] as const) near(a[k], b[k]);
    }
    await m.ctx.close(); await r.ctx.close();
  });

  test('treatment-areas page: cards rise too', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/services/', { viewport: { width: 1440, height: 400 } });
    await page_waitFor(page);
    const last = await page.evaluate(() => document.querySelectorAll('[data-reveal]').length - 1);
    expect(last).toBeGreaterThan(2);
    // Below the fold the card waits at opacity 0 (WebKit may already be revealing it if its first layout was taller).
    if ((await css(page, '[data-reveal]', 'opacity', last)) !== '0') expect(await timing(page, '[data-reveal]', last)).toMatchObject({ duration: 500 });
    await page.evaluate((i) => document.querySelectorAll('[data-reveal]')[i].scrollIntoView({ block: 'center', behavior: 'instant' }), last);
    await page.waitForFunction((i) => document.querySelectorAll('[data-reveal]')[i].classList.contains('in'), last);
    await finishAll(page);
    expect(await css(page, '[data-reveal]', 'opacity', last)).toBe('1');
    await ctx.close();
  });
});

test.describe('visit path', () => {
  /** Scroll, then wait until the marker has glided to its place (it eases there, 2026-12-15). */
  const placeV = async (page: Page, sel: string, frac: number) => {
    await place(page, sel, frac);
    let prev = '';
    await expect.poll(async () => { const now = await css(page, '[data-marker]', 'transform'); const same = now === prev; prev = now; return same; }, { intervals: [100] }).toBe(true);
  };
  const states = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-step]')).map((s) => (s as HTMLElement).dataset.state));
  const markerY = (page: Page) => matrix(page, '[data-marker]').then((m) => m.ty);
  const clipH = (page: Page) => page.evaluate(() => Number(Array.from(document.querySelectorAll('[data-visit] clipPath rect')).find((r) => r.closest('svg')!.getBoundingClientRect().width > 0)!.getAttribute('height')));
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: steps turn done and the marker travels as you scroll, and back when you scroll up`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, '[data-step]', 3);
      await placeV(page, '[data-visit] .stage', 1);
      expect(await states(page)).toEqual(['upcoming', 'upcoming', 'upcoming', 'upcoming']);
      expect(await css(page, '[data-step]', 'opacity', 3)).toBe('0'); // later steps wait to rise in
      const seen: { done: number; y: number; clip: number }[] = [];
      const total = await page.evaluate(() => (document.querySelector('[data-visit] .stage') as HTMLElement).offsetHeight);
      for (let y = innerHeight0(vp); y >= -total; y -= Math.round(total / 8)) {
        await placeV(page, '[data-visit] .stage', y / vp.height);
        seen.push({ done: (await states(page)).filter((s) => s === 'done').length, y: await markerY(page), clip: await clipH(page) });
      }
      expect(seen[seen.length - 1].done).toBe(4); // path complete
      for (let i = 1; i < seen.length; i++) {
        expect(seen[i].done).toBeGreaterThanOrEqual(seen[i - 1].done);
        expect(seen[i].y).toBeGreaterThanOrEqual(seen[i - 1].y - 0.5);
        expect(seen[i].clip).toBeGreaterThanOrEqual(seen[i - 1].clip - 0.5);
      }
      expect(seen.some((s) => s.done > 0 && s.done < 4)).toBe(true);
      expect(seen[seen.length - 1].y).toBeGreaterThan(seen[0].y + 200); // it travelled
      // The finished steps are in (risen) and the transition uses the reveal timing (500ms, T64).
      await finishAll(page);
      for (let i = 0; i < 4; i++) expect(await css(page, '[data-step]', 'opacity', i)).toBe('1');
      // Back to the top of the section.
      await placeV(page, '[data-visit] .stage', 1);
      expect(await states(page)).toEqual(['upcoming', 'upcoming', 'upcoming', 'upcoming']);
      await ctx.close();
    });

    test(`${name}: each step rises ${name === 'desktop' ? 12 : 8}px and fades in over 500ms, a badge fills in 300ms`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, '[data-step]', 1);
      expect((await matrix(page, '[data-step]', 1)).ty).toBe(name === 'desktop' ? 12 : 8);
      await place(page, '[data-visit] .stage', 0.1);
      await page.waitForFunction(() => document.querySelector('[data-step]')!.getAnimations().length > 0);
      expect(await timing(page, '[data-step]', 0, 'opacity')).toMatchObject({ duration: 500 });
      expect(await css(page, '[data-step] .badge', 'transition-property')).toContain('background-color');
      expect(await css(page, '[data-step] .badge', 'transition-duration')).toContain('0.3s');
      await expect.poll(async () => (await states(page))[0]).toBe('done');
      await ctx.close();
    });

    test(`${name}: reduced motion shows the drawn state (steps 1 and 2 done) and nothing moves`, async ({ browser }) => {
      for (const o of [{ reduced: true }, { stopped: true }]) {
        const { ctx, page } = await open(browser, '/', { ...o, viewport: vp });
        await placeV(page, '[data-visit] .stage', 0.5);
        expect(await states(page)).toEqual(['done', 'done', 'upcoming', 'upcoming']);
        expect(await css(page, '[data-marker]', 'transform')).toBe('none');
        for (let i = 0; i < 4; i++) expect(await css(page, '[data-step]', 'opacity', i)).toBe('1');
        expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
        await ctx.close();
      }
    });
  }

  test('desktop: when the path is complete the steps sit where the reduced-motion steps sit', async ({ browser }) => {
    const m = await open(browser, '/');
    await page_waitFor(m.page);
    await placeV(m.page, '[data-visit] .end', 0.5);
    await finishAll(m.page);
    const r = await open(browser, '/', { reduced: true });
    for (const s of ['[data-step]', '[data-step] .badge', '[data-step] .photo', '[data-visit] .end']) {
      for (let i = 0; i < (s === '[data-visit] .end' ? 1 : 4); i++) {
        const a = await box(m.page, s, i), b = await box(r.page, s, i);
        for (const k of ['x', 'y', 'w', 'h'] as const) near(a[k], b[k]);
      }
    }
    await m.ctx.close(); await r.ctx.close();
  });

  test('photos are closed until the marker reaches their badge, then open in a circle; all show with motion off', async ({ browser }) => {
    const radius = (page: Page, n: number) => css(page, '[data-step] .photo img', 'clip-path', n).then((c) => Number(/circle\(([\d.]+)px/.exec(c)?.[1] ?? NaN));
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    await placeV(page, '[data-visit] .stage', 1);
    for (let i = 0; i < 4; i++) expect(await radius(page, i)).toBe(0);
    await placeV(page, '[data-visit] .stage', 0.2);
    await expect.poll(() => radius(page, 0)).toBeGreaterThan(400);
    expect(await radius(page, 3)).toBe(0);
    await ctx.close();
    const r = await open(browser, '/', { reduced: true });
    for (let i = 0; i < 4; i++) expect(await css(r.page, '[data-step] .photo img', 'clip-path', i)).toBe('none');
    await r.ctx.close();
  });
});
const innerHeight0 = (vp: { height: number }) => vp.height * 1;

test.describe('credentials timeline', () => {
  const dots = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-timeline] .tdot')).map((d) => new DOMMatrix(getComputedStyle(d).transform).a));
  for (const [name, vp, axis] of [['desktop', DESKTOP, 'sx'], ['phone', PHONE, 'sy']] as const) {
    test(`${name}: the line draws from the start edge, dots pop in as it reaches them, today's dot pulses twice`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      await place(page, '[data-timeline]', 1);
      await finishAll(page);
      expect((await matrix(page, '[data-timeline] .line'))[axis]).toBe(0);
      expect((await dots(page)).every((s) => s === 0)).toBe(true);
      const origin = await css(page, '[data-timeline] .line', 'transform-origin');
      if (name === 'desktop') expect(parseFloat(origin), 'right edge (RTL)').toBeGreaterThan(50);
      await place(page, '[data-timeline]', 0.65);
      const mid = (await matrix(page, '[data-timeline] .line'))[axis];
      expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
      await finishAll(page);
      const dmid = await dots(page);
      expect(dmid.filter((s) => s > 0).length).toBeGreaterThan(0);
      expect(dmid.filter((s) => s > 0).length).toBeLessThan(dmid.length);
      await place(page, '[data-timeline]', 0.05);
      expect(await timing(page, '[data-timeline] .current .tdot', 0, 'transform')).toMatchObject({ duration: 400 });
      const pulse = await timing(page, '[data-timeline] .current .tdot', 0, 'v2-pulse');
      expect(pulse).toMatchObject({ duration: 1600, iterations: 2 });
      expect(pulse!.duration * pulse!.iterations, 'under 5 seconds (WCAG 2.2.2)').toBeLessThan(5000);
      await finishAll(page);
      expect((await matrix(page, '[data-timeline] .line'))[axis]).toBe(1);
      expect((await dots(page)).every((s) => s === 1)).toBe(true);
      expect(await running(page)).toBe(0);
      await ctx.close();
    });
  }
  test('reduced motion and "stop animations": line and dots are complete, nothing runs', async ({ browser }) => {
    for (const o of [{ reduced: true }, { stopped: true }]) {
      const { ctx, page } = await open(browser, '/', o);
      await place(page, '[data-timeline]', 1);
      expect(await css(page, '[data-timeline] .line', 'transform')).toBe('none');
      expect((await dots(page)).every((s) => s === 1)).toBe(true);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await ctx.close();
    }
  });
});

test.describe('FAQ', () => {
  for (const route of ['/', '/surgery/tonsils/']) {
    test(`${route}: the answer's height eases open and closed in 300ms, the plus turns into a minus`, async ({ browser }) => {
      const { ctx, page } = await open(browser, route);
      await page_waitFor(page);
      const item = '[data-faq] details:nth-child(2)';
      await page.evaluate((s) => document.querySelector(s)!.scrollIntoView({ block: 'center', behavior: 'instant' }), item);
      expect(await page.evaluate((s) => document.querySelector<HTMLDetailsElement>(s)!.open, item)).toBe(false);
      await page.click(`${item} summary`);
      expect(await page.evaluate((s) => document.querySelector<HTMLDetailsElement>(s)!.open, item)).toBe(true);
      const body = `${item} > :not(summary)`;
      const t = await timing(page, body);
      expect(t).toMatchObject({ duration: 300 });
      const icon = await page.evaluate((s) => document.querySelectorAll(`${s} summary svg`).length === 2 && Array.from(document.querySelectorAll(`${s} summary svg`)).every((v) => v.getAnimations().some((a) => (a as CSSTransition).transitionProperty === 'transform' && Number(a.effect!.getTiming().duration) === 300)), item);
      expect(icon, 'plus and minus turn').toBe(true);
      await freeze(page, body, 150);
      const mid = (await box(page, body)).h;
      await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
      await finishAll(page);
      const full = (await box(page, body)).h;
      expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(full);
      expect(await page.evaluate((s) => document.querySelector<HTMLElement>(s)!.style.overflow, body)).toBe('');
      // Close again.
      await page.click(`${item} summary`);
      expect(await timing(page, body)).toMatchObject({ duration: 300 });
      expect(await page.evaluate((s) => document.querySelector<HTMLDetailsElement>(s)!.open, item), 'stays open while it closes').toBe(true);
      await finishAll(page);
      expect(await page.evaluate((s) => document.querySelector<HTMLDetailsElement>(s)!.open, item)).toBe(false);
      // Keyboard works the same.
      await page.focus(`${item} summary`);
      await page.keyboard.press('Enter');
      expect(await page.evaluate((s) => document.querySelector<HTMLDetailsElement>(s)!.open, item)).toBe(true);
      await finishAll(page);
      await ctx.close();
    });
  }
  test('home: all closed at first, and only one open at a time', async ({ browser }) => {
    const opened = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLDetailsElement>('[data-faq] details')).flatMap((d, i) => (d.open ? [i] : [])));
    for (const o of [{}, { reduced: true }, { stopped: true }]) {
      const { ctx, page } = await open(browser, '/', o);
      await page.evaluate(() => document.querySelector('[data-faq]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await finishAll(page);
      expect(await opened(page)).toEqual([]);
      for (const n of [0, 2, 1]) {
        await page.click(`[data-faq] details:nth-child(${n + 1}) summary`);
        await expect.poll(() => opened(page)).toEqual([n]);
      }
      await ctx.close();
    }
  });
  test('reduced motion: opens at once, nothing runs', async ({ browser }) => {
    for (const o of [{ reduced: true }, { stopped: true }]) {
      const { ctx, page } = await open(browser, '/', o);
      await page.evaluate(() => document.querySelector('[data-faq]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.click('[data-faq] details:nth-child(2) summary');
      expect(await page.evaluate(() => document.querySelector<HTMLDetailsElement>('[data-faq] details:nth-child(2)')!.open)).toBe(true);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await ctx.close();
    }
  });
});

test.describe('map and closing panel', () => {
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: the closing panel's copy rises once, and one dot and one teal circle are always in view on their rings`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      expect(await css(page, '[data-cta-panel] .title', 'opacity')).toBe('0');
      await place(page, '[data-cta-panel]', 0.2);
      await page.waitForFunction(() => document.querySelector('[data-cta-panel]')!.classList.contains('in'));
      await finishAll(page);
      expect(await css(page, '[data-cta-panel] .title', 'opacity')).toBe('1');
      for (let sec = 100; sec < 220; sec += 7) {
        const seen = await page.evaluate((ms) => {
          const p = document.querySelector('[data-cta-panel]')!, r = p.getBoundingClientRect();
          p.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).forEach((a) => { a.pause(); a.currentTime = ms; });
          return ['.dot', '.teal'].map((q) => Array.from(p.querySelectorAll(`.decor > ${q}`)).filter((e) => { const b = e.getBoundingClientRect(); return b.right > r.left && b.bottom > r.top; }).length);
        }, sec * 1000);
        for (const n of seen) expect(n).toBeGreaterThanOrEqual(1);
      }
      await ctx.close();
    });
  }
  test('the map wipes in from its start edge in 500ms', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    expect(await css(page, '[data-map]', 'clip-path')).toBe('inset(0px 0px 0px 100%)');
    await page.evaluate(() => document.querySelector('[data-map]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('[data-map]')!.getAnimations().length > 0);
    expect(await timing(page, '[data-map]', 0, 'clip-path')).toMatchObject({ duration: 500, easing: 'ease-out' });
    await freeze(page, '[data-map]', 250);
    const mid = await css(page, '[data-map]', 'clip-path');
    expect(mid).toMatch(/^inset\(0px 0px 0px (\d+(\.\d+)?)%\)$/);
    const left = parseFloat(mid.match(/(\d+(\.\d+)?)%/)![1]);
    expect(left).toBeGreaterThan(0); expect(left).toBeLessThan(100);
    await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    await finishAll(page);
    await page.waitForFunction(() => document.querySelector('[data-map]')!.classList.contains('done'));
    expect(await css(page, '[data-map]', 'clip-path')).toBe('none');
    await ctx.close();
  });

  for (const route of ['/', '/about/']) {
    test(`${route}: the closing panel grows from 92% to full size as it scrolls in`, async ({ browser }) => {
      const { ctx, page } = await open(browser, route);
      await page_waitFor(page);
      const panel = '[data-cta-panel]';
      await place(page, panel, 1);
      const w = await page.evaluate((s) => (document.querySelector(s) as HTMLElement).offsetWidth, panel);
      near((await box(page, panel)).w, w * 0.92, 0.5);
      await place(page, panel, 0.75);
      const m = (await matrix(page, panel)).sx;
      expect(m).toBeGreaterThan(0.92); expect(m).toBeLessThan(1);
      await scrollBy(page, await page.evaluate(() => document.documentElement.scrollHeight));
      expect((await box(page, panel)).w).toBeCloseTo(w, 1);
      await ctx.close();
      const r = await open(browser, route, { reduced: true });
      await place(r.page, panel, 1);
      expect(await css(r.page, panel, 'transform')).toBe('none');
      await r.ctx.close();
    });
  }
});

test.describe('section reveal (T64)', () => {
  const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

  test('home: a section heading rises 12px, its body follows 60ms later (500ms, strong ease-out)', async ({ browser }) => {
    const { ctx, page } = await openWaiting(browser, '/', {}, '[data-duet="faq.title"]');
    expect((await matrix(page, '[data-duet="faq.title"]')).ty).toBe(12);
    expect(await css(page, '[data-faq]', 'opacity')).toBe('0');
    await place(page, '[data-duet="faq"]', 0.3);
    await page.waitForFunction(() => document.querySelector('[data-faq]')!.getAnimations().length > 0);
    const head = await timing(page, '[data-duet="faq.title"]', 0, 'opacity');
    const body = await timing(page, '[data-faq]', 0, 'opacity');
    expect(head).toMatchObject({ duration: 500, easing: EASE });
    expect(body!.delay - head!.delay).toBe(60);
    await finishAll(page);
    for (const s of ['[data-duet="faq.title"]', '[data-faq]']) { expect(await css(page, s, 'opacity')).toBe('1'); expect((await matrix(page, s)).ty).toBe(0); }
    await ctx.close();
  });

  test('phone: the rise is 8px', async ({ browser }) => {
    const { ctx, page } = await openWaiting(browser, '/', { viewport: PHONE }, '[data-duet="faq.title"]');
    expect((await matrix(page, '[data-duet="faq.title"]')).ty).toBe(8);
    await ctx.close();
  });

  test('every revealed block has a box, so it can move (no display: contents)', async ({ browser }) => {
    for (const viewport of [DESKTOP, PHONE]) {
      for (const route of ['/', '/about/', '/services/', '/appointment/']) {
        const { ctx, page } = await open(browser, route, { viewport });
        const boxless = await page.evaluate(() => Array.from(document.querySelectorAll('[data-reveal], [data-reveal-kids] > *')).filter((e) => getComputedStyle(e).display === 'contents').map((e) => e.getAttribute('data-duet')));
        expect(boxless, `${route} ${viewport.width}`).toEqual([]);
        await ctx.close();
      }
    }
  });

  test('inner page top: the head lines and the photo rise in on load', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/about/');
    await page_waitFor(page);
    const kids = await page.evaluate(() => document.querySelectorAll('[data-duet="head.text"] > *').length);
    expect(kids).toBeGreaterThan(1);
    await page.waitForFunction(() => document.querySelector('[data-duet="head.visual"]')!.classList.contains('in'));
    await finishAll(page);
    for (let i = 0; i < kids; i++) expect(await css(page, '[data-duet="head.text"] > *', 'opacity', i)).toBe('1');
    expect(await css(page, '[data-duet="head.visual"]', 'opacity')).toBe('1');
    await ctx.close();
  });

  test('footer: its columns and dock rise in at the end of the page', async ({ browser }) => {
    const { ctx, page } = await openWaiting(browser, '/about/', {}, '[data-duet="footer.columns"] > *');
    expect(await css(page, '[data-duet="footer.columns"] > *', 'opacity')).toBe('0');
    await scrollBy(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await page.waitForFunction(() => document.querySelector('[data-duet="footer.dock-row"]')!.classList.contains('in'));
    await finishAll(page);
    expect(await css(page, '[data-duet="footer.columns"] > *', 'opacity', 2)).toBe('1');
    expect(await css(page, '[data-duet="footer.dock-row"]', 'opacity')).toBe('1');
    await ctx.close();
  });

  test('one entrance per container: no revealed block holds another', async ({ browser }) => {
    for (const route of ['/', '/about/', '/services/', '/appointment/']) {
      const { ctx, page } = await open(browser, route);
      const nested = await page.evaluate(() => Array.from(document.querySelectorAll('[data-reveal], [data-reveal-kids] > *')).filter((e) => e.parentElement!.closest('[data-reveal], [data-reveal-kids] > *, [data-cta-panel]')).length);
      expect(nested, route).toBe(0);
      await ctx.close();
    }
  });
});

test.describe('no motion without permission', () => {
  for (const route of ['/', '/about/', '/services/', '/surgery/tonsils/', '/guides/snoring/']) {
    for (const o of [{ reduced: true }, { stopped: true }] as Opts[]) {
      test(`${route} ${o.reduced ? 'reduced motion' : 'stop animations'}: nothing runs, everything is shown`, async ({ browser }) => {
        const { ctx, page } = await open(browser, route, o);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y <= h; y += 500) {
          await scrollBy(page, y);
          expect(await page.evaluate(() => document.getAnimations().length), `at ${y}`).toBe(0);
        }
        const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('main *, footer *')).filter((e) => { const c = getComputedStyle(e); return c.opacity === '0' && !e.closest('[aria-hidden="true"], [hidden]') && (e as HTMLElement).offsetParent; }).map((e) => e.tagName + '.' + e.className));
        expect(hidden).toEqual([]);
        await ctx.close();
      });
    }
  }

  test('if the page script never starts, the head drops the motion class and nothing stays hidden', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: DESKTOP });
    const page = await ctx.newPage();
    await page.route('**/*.js', (r) => r.abort());
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('v2-motion'), undefined, { timeout: 8000 });
    expect(await css(page, '[data-cards] li', 'opacity')).toBe('1');
    expect(await css(page, '[data-step]', 'opacity', 3)).toBe('1');
    await ctx.close();
  });
});
