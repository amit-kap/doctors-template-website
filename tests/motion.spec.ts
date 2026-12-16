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
/** The elements that enter in the shared entrance (#70). Must match the CSS and `v2-motion.ts`. */
const REVEAL = '[data-seq], [data-reveal], [data-reveal-kids] > :not([data-reveal-kids]:not([data-seq])), [data-cta-panel] > :not(.decor, .sr-only)';
/** Current rise in px of the `translate` property (the entrance moves with `translate`, so it never clashes with a hover transform). */
const lift = (page: Page, sel: string, n = 0) => page.evaluate(([s, i]) => { const t = getComputedStyle(document.querySelectorAll(s as string)[i as number]).translate; return t === 'none' ? 0 : parseFloat(t.split(' ')[1] ?? '0'); }, [sel, n] as const);
/** The entrance animation (`v2-reveal`) of every match, in document order: null once it has ended. */
const entrances = (page: Page, sel: string) => page.evaluate((s) => Array.from(document.querySelectorAll(s)).map((el) => {
  const a = el.getAnimations().find((x) => (x as CSSAnimation).animationName === 'v2-reveal');
  if (!a) return null;
  const t = a.effect!.getTiming();
  return { delay: Number(t.delay), duration: Number(t.duration), easing: (a.effect as KeyframeEffect).getKeyframes()[0].easing as string };
}), sel);
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length);

test.describe('hero, on load', () => {
  // The hero plays on load with the shared entrance (#70) through CSS alone: 800ms, rise 24px, 150ms apart, top to bottom.
  // On desktop the photo is the highest, so it leads; on phones it sits under the copy and comes last.
  const ORDER = {
    desktop: ['[data-hero-visual]', '[data-hero] .tag', '[data-hero] .line-1', '[data-hero] .line-2', '[data-hero] .intro', '[data-hero] .actions', '[data-hero] .address'],
    phone: ['[data-hero] .tag', '[data-hero] .line-1', '[data-hero] .line-2', '[data-hero] .intro', '[data-hero] .actions', '[data-hero] .address', '[data-hero-visual]'],
  };
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: the parts come in one after another, 800ms each, 150ms apart, rising 24px`, async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: 'no-preference', viewport: vp, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/', { waitUntil: 'commit' });
      await page.waitForFunction(() => document.querySelector('[data-hero] .address')?.getAnimations().length);
      ORDER[name].forEach(() => 0);
      for (const [i, sel] of ORDER[name].entries()) {
        const t = await timing(page, sel, 0, 'v2-reveal');
        expect(t, sel).toMatchObject({ name: 'v2-reveal', duration: 800, iterations: 1, easing: EASE });
        near(t!.delay, i * 150, 0.01); // CSS calc() leaves float dust
      }
      // The old rise / photo fade keyframes are gone.
      expect(await page.evaluate(() => document.getAnimations().filter((a) => ['v2-rise', 'v2-photo'].includes((a as CSSAnimation).animationName)).length)).toBe(0);
      // The peach marker still wipes in behind its word, from the inline-start edge (the right, in Hebrew), 300ms after its line starts.
      const line2 = await timing(page, '[data-hero] .line-2', 0, 'v2-reveal');
      const marker = await timing(page, '[data-hero] .marker', 0, 'v2-wipe');
      expect(marker).toMatchObject({ name: 'v2-wipe', duration: 600, easing: 'ease-out' });
      near(marker!.delay, line2!.delay + 300, 0.01);
      // Held at the start every part is hidden and 24px low; held mid-way it is part-way; at the end it is in place.
      await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).forEach((a) => a.pause()));
      for (const sel of ORDER[name]) {
        const delay = Math.round((await timing(page, sel, 0, 'v2-reveal'))!.delay);
        await page.evaluate(([s, t]) => { const a = document.querySelector(s as string)!.getAnimations().find((x) => (x as CSSAnimation).animationName === 'v2-reveal')!; a.currentTime = t as number; }, [sel, delay] as const);
        expect(await css(page, sel, 'opacity'), `${sel} at its start`).toBe('0');
        near(await lift(page, sel), 24, 0.05);
        await page.evaluate(([s, t]) => { document.querySelector(s as string)!.getAnimations().find((x) => (x as CSSAnimation).animationName === 'v2-reveal')!.currentTime = (t as number) + 300; }, [sel, delay] as const);
        const o = Number(await css(page, sel, 'opacity'));
        expect(o, `${sel} part-way`).toBeGreaterThan(0); expect(o).toBeLessThan(1);
        const y = await lift(page, sel);
        expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(24);
      }
      await page.evaluate(() => document.getElementsByClassName('marker')[0].getAnimations().forEach((a) => { a.currentTime = Number(a.effect!.getTiming().delay) + 300; }));
      const w = await matrix(page, '[data-hero] .marker');
      expect(w.sx, 'marker part-drawn').toBeGreaterThan(0); expect(w.sx).toBeLessThan(1);
      if (name === 'desktop') {
        const origin = parseFloat(await css(page, '[data-hero] .marker', 'transform-origin'));
        const mw = await page.evaluate(() => (document.querySelector('[data-hero] .marker') as HTMLElement).offsetWidth);
        expect(origin, 'the wipe starts at the right edge').toBeGreaterThanOrEqual(mw - 1);
      }
      await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
      await finishAll(page);
      expect(await running(page)).toBe(0);
      for (const sel of ORDER[name]) { expect(await css(page, sel, 'opacity'), sel).toBe('1'); expect(await lift(page, sel), sel).toBe(0); }
      expect((await matrix(page, '[data-hero] .marker')).sx).toBe(1);
      await ctx.close();
    });
  }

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

  for (const route of ['/about/', '/services/', '/surgery/tonsils/', '/appointment/', '/accessibility/', '/privacy/']) {
    test(`${route}: the page head's circles turn at the hero's speeds`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      await page.goto(route);
      const loops = await page.evaluate(() => Array.from(document.querySelectorAll('.head [data-orbit-motion] > *')).flatMap((e) =>
        e.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).map((a) => `${e.classList[0]} ${a.effect!.getTiming().duration}`)));
      expect(loops).toEqual(expect.arrayContaining(['disc 24000', 'teal 80000']));
      expect(loops.filter((l) => l === 'teal 80000')).toHaveLength(2);
      if (!['/about/', '/surgery/tonsils/'].includes(route)) expect(loops).toContain('dot 60000');
      await ctx.close();
    });
  }

  test('the loops pause while the hero is off screen', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    await scrollBy(page, 2400);
    // `data-off` is set on the figure that loops ([data-orbit-motion]), the thing the IntersectionObserver watches.
    await page.waitForFunction(() => document.querySelector('[data-hero-visual] [data-orbit-motion]')!.hasAttribute('data-off'));
    expect(await page.evaluate(() => document.querySelector('[data-hero-visual] [data-orbit-motion] > .dot')!.getAnimations()[0].playState)).toBe('paused');
    await scrollBy(page, 0);
    await page.waitForFunction(() => !document.querySelector('[data-hero-visual] [data-orbit-motion]')!.hasAttribute('data-off'));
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
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: cards and bubbles take the shared entrance (800ms, rise 24px), one after another`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, '[data-cards] li');
      expect(await css(page, '[data-cards] li', 'opacity')).toBe('0');
      await page.evaluate(() => document.querySelector('[data-cards]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('[data-cards] li')!.getAnimations().length > 0);
      const t = (await entrances(page, '[data-cards] li')).filter((x) => x !== null);
      expect(t.length).toBeGreaterThanOrEqual(1);
      for (const x of t) expect(x).toMatchObject({ duration: 800, easing: EASE });
      // Cards that start in the same pass come 150ms after each other (never together, never in the wrong order).
      for (let i = 1; i < t.length; i++) near(t[i]!.delay - t[i - 1]!.delay, 150, 3);
      await freeze(page, '[data-cards] li', 0);
      near(await lift(page, '[data-cards] li'), 24, 0.05);
      await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
      await finishAll(page);
      for (let i = 0; i < 4; i++) { expect(await css(page, '[data-cards] li', 'opacity', i)).toBe('1'); expect(await lift(page, '[data-cards] li', i)).toBe(0); }
      // Guide bubbles do the same.
      expect(await css(page, '[data-bubbles] li', 'opacity')).toBe('0');
      await page.evaluate(() => document.querySelector('[data-bubbles]')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('[data-bubbles] li')!.getAnimations().length > 0);
      expect(await timing(page, '[data-bubbles] li', 0, 'v2-reveal')).toMatchObject({ duration: 800, easing: EASE });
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
    if ((await css(page, '[data-reveal]', 'opacity', last)) !== '0') expect(await timing(page, '[data-reveal]', last, 'v2-reveal')).toMatchObject({ duration: 800 });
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
      expect(await css(page, STEP_PARTS, 'opacity', 9)).toBe('0'); // the later steps' parts wait to come in (#70)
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
      // The steps the path has passed have come in.
      await finishAll(page);
      const parts = await page.evaluate((sel) => document.querySelectorAll(sel).length, STEP_PARTS);
      for (let i = 0; i < parts; i++) expect(await css(page, STEP_PARTS, 'opacity', i)).toBe('1');
      // Back to the top of the section.
      await placeV(page, '[data-visit] .stage', 1);
      expect(await states(page)).toEqual(['upcoming', 'upcoming', 'upcoming', 'upcoming']);
      await ctx.close();
    });

    test(`${name}: each step's parts come in with the shared entrance (800ms, 24px), the badge fills in 300ms`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, STEP_PARTS, 4);
      expect(await css(page, STEP_PARTS, 'opacity', 4)).toBe('0');
      await place(page, '[data-visit] .stage', 0.1);
      await page.waitForFunction(() => document.querySelector('[data-step] [data-reveal]')!.getAnimations().length > 0);
      expect(await timing(page, '[data-step] [data-reveal]', 0, 'v2-reveal')).toMatchObject({ duration: 800, easing: EASE });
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
        expect(await css(page, STEP_PARTS, 'opacity', 4)).toBe('1');
        expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
        await ctx.close();
      }
    });
  }

  test('each step runs its own sequence: parts 150ms apart, top to bottom, and a step does not wait for the one before it', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/', { viewport: { width: 1440, height: 560 } });
    await page_waitFor(page);
    const delays = (k: number) => page.evaluate(([n, sel]) => {
      const step = document.querySelectorAll('[data-step]')[n as number];
      return Array.from(step.querySelectorAll(sel as string)).flatMap((e) => { const a = e.getAnimations().find((x) => (x as CSSAnimation).animationName === 'v2-reveal'); return a ? [Number(a.effect!.getTiming().delay)] : []; }).sort((a, b) => a - b);
    }, [k, STEP_PARTS.replace('[data-step] ', '')] as const);
    // Bring step 2 in (parts that enter in one pass play in one queue, so step 3 must still be below the fold), then go straight to step 3 while step 2 is still playing:
    // step 3 starts at once, on its own clock, not after step 2's last part.
    const parts = STEP_PARTS.replace('[data-step] ', '');
    const goTo = (n: number, frac: number) => page.evaluate(([i, f]) => { const st = document.querySelectorAll('[data-step]')[i as number]; scrollTo({ top: st.getBoundingClientRect().top + scrollY - innerHeight * (f as number), behavior: 'instant' }); }, [n, frac] as const);
    const started = (n: number) => page.evaluate(([i, sel]) => { const all = Array.from(document.querySelectorAll('[data-step]')[i as number].querySelectorAll(sel as string)); return all.length > 0 && all.every((e) => e.classList.contains('in')); }, [n, parts] as const);
    await goTo(1, 0.1);
    await page.waitForFunction((n) => document.querySelectorAll('[data-step]')[n as number].querySelector('.in') !== null, 1);
    expect(await started(1), 'every part of step 2 has started').toBe(true);
    const d1 = await delays(1);
    expect(d1.length, 'step 2 still playing').toBeGreaterThanOrEqual(3);
    for (let i = 1; i < d1.length; i++) near(d1[i] - d1[i - 1], 150, 3);
    await goTo(2, 0.1);
    await page.waitForFunction((n) => document.querySelectorAll('[data-step]')[n as number].querySelector('.in') !== null, 2);
    const d = await delays(2);
    expect(d.length, 'step 3 parts entering').toBeGreaterThanOrEqual(2);
    near(d[0], 0, 60);
    for (let i = 1; i < d.length; i++) near(d[i] - d[i - 1], 150, 3);
    await ctx.close();
  });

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

  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: the marker uncovers each photo from top to bottom, level with it on every frame; all show with motion off`, async ({ browser }) => {
      const opened = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-step] .photo')).map((e) => Number(e.style.getPropertyValue('--open'))));
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      await placeV(page, '[data-visit] .stage', 1);
      expect(await opened(page)).toEqual([0, 0, 0, 0]);
      expect(await css(page, '[data-step] .photo', 'clip-path', 0)).toContain('100%');
      // Scroll through the whole path and compare the photo's open edge with the marker on every frame.
      const seen = await page.evaluate(async () => {
        const stage = document.querySelector('[data-visit] .stage')!, marker = document.querySelector('[data-marker]')!;
        const from = scrollY, to = from + stage.getBoundingClientRect().height + innerHeight * 0.4;
        const out: { step: number; gap: number; opacity: string; time: string }[] = [];
        // The last 120 frames stay in place, for the marker to glide to the end.
        for (let y = from; y < to + 120 * 20; y += 20) {
          scrollTo({ top: Math.min(y, to), behavior: 'instant' });
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
          const m = marker.getBoundingClientRect();
          document.querySelectorAll<HTMLElement>('[data-step] .photo').forEach((e, step) => {
            const r = e.getBoundingClientRect(), o = Number(e.style.getPropertyValue('--open')), c = getComputedStyle(e);
            if (o > 0 && o < 1) out.push({ step, gap: Math.abs(r.top + r.height * o - (m.top + m.height / 2)), opacity: c.opacity, time: c.transitionDuration });
          });
        }
        return out;
      });
      expect(new Set(seen.map((x) => x.step)).size, 'every photo was seen opening').toBe(4);
      // The phone's path ends 8px above the last photo's foot, which the opening makes up for.
      expect(Math.max(...seen.map((x) => x.gap))).toBeLessThan(name === 'phone' ? 10 : 2);
      expect(seen.every((x) => x.opacity === '1' && x.time === '0s'), 'nothing else delays the photo').toBe(true);
      await placeV(page, '[data-visit] .end', 0.5);
      expect(await opened(page)).toEqual([1, 1, 1, 1]);
      await ctx.close();
      const r = await open(browser, '/', { reduced: true, viewport: vp });
      for (let i = 0; i < 4; i++) expect(await css(r.page, '[data-step] .photo', 'clip-path', i)).toBe('none');
      await r.ctx.close();
    });
  }
});
/** Every part of a visit step that enters on its own. */
const STEP_PARTS = '[data-step] :is([data-reveal], [data-reveal-kids] > *)';
const innerHeight0 = (vp: { height: number }) => vp.height * 1;

test.describe('credentials timeline (#71)', () => {
  // No scroll animation and no pin: the timeline is complete from the start and comes in as one element with the section entrance.
  const T = '[data-duet="cred.timeline"]';
  const state = (page: Page) => page.evaluate((t) => {
    const tl = document.querySelector(t)!;
    const line = tl.querySelector('.line')!;
    const dots = Array.from(tl.querySelectorAll('.tdot'));
    const texts = Array.from(tl.querySelectorAll('.item-title, .item-place, .year'));
    return {
      line: getComputedStyle(line).transform, lineAnims: line.getAnimations().length,
      dots: dots.map((d) => getComputedStyle(d).transform), dotAnims: dots.map((d) => d.getAnimations().map((x) => `${(x as CSSAnimation).animationName} ${x.effect!.getTiming().duration}`).join()),
      texts: texts.map((x) => getComputedStyle(x).opacity), textTransforms: texts.map((x) => getComputedStyle(x).transform),
      loops: tl.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== 1).length,
      position: getComputedStyle(tl.closest('[data-duet="cred.panel"]')!).position,
    };
  }, T);
  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: line, dots and station text are complete before any scrolling within it, and only today's dot blinks and its ring pulses`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      // Scrolled just to its edge (so it can be measured), the timeline is already whole: only the section entrance may run on it.
      await place(page, T, 1);
      const a = await state(page);
      expect(a.line, 'line is not scaled').toBe('none');
      expect(a.lineAnims, 'no line animation').toBe(0);
      expect(a.dots.every((d) => d === 'none'), 'dots are not scaled').toBe(true);
      expect(a.dotAnims.slice(0, -1).every((x) => x === ''), 'the past dots are still').toBe(true);
      expect(a.dotAnims.at(-1), 'today blinks').toBe('v2-blink 2000,v2-ring 2000');
      expect(a.texts.length > 0 && a.texts.every((o) => o === '1'), 'station text is not waiting for the line').toBe(true);
      expect(a.textTransforms.every((t) => t === 'none'), 'station text does not rise on its own').toBe(true);
      expect(a.loops, 'only its blink and ring repeat in the timeline').toBe(2);
      // It takes the same entrance as the other elements of its section (opacity and `translate` of the whole list, once).
      await place(page, T, 0.5);
      await page.waitForFunction((t) => document.querySelector(t)!.classList.contains('in'), T);
      await finishAll(page);
      expect(await css(page, T, 'opacity')).toBe('1');
      expect(await lift(page, T)).toBe(0);
      // Nothing changes while scrolling along it (compared at four positions), and nothing pins: it moves 1:1 with the page.
      const before = await state(page);
      const y0 = (await box(page, T)).y;
      for (const f of [0.8, 0.4, 0.1]) {
        await place(page, T, f);
        const now = await state(page);
        expect(now).toEqual(before);
        near((await box(page, T)).y - y0, 0, 0.6); // document position is fixed: no spacer, no sticky panel
        expect(await page.evaluate((t) => { const r = document.querySelector(t)!.getBoundingClientRect(); return Math.round(r.top / innerHeight * 10) / 10; }, T)).toBeCloseTo(f, 0);
      }
      expect(await page.evaluate(() => document.querySelectorAll('[data-pin], [data-pin-spacer]').length)).toBe(0);
      await ctx.close();
    });
  }
  test("today's ring keeps its thickness as it grows, and the white that ends the line stays put", async ({ browser }) => {
    for (const [url, sel] of [['/', '.current .tdot'], ['/about/', '.now .tl-dot']]) {
      const { ctx, page } = await open(browser, url);
      const at = (t: number) => page.evaluate(([q, ms]) => {
        const e = document.querySelector(q as string)!;
        e.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms as number; });
        return Array.from(getComputedStyle(e).boxShadow.matchAll(/0px 0px 0px ([\d.]+)px/g), (m) => Number(m[1])); // inner white, ring, outer white
      }, [sel, t] as const);
      const rest = await at(0), wide = await at(1000);
      expect(rest).toHaveLength(3);
      near(wide[1] - rest[1], 2, 0.1);
      near(wide[1] - wide[0], rest[1] - rest[0], 0.1);
      near(wide[2], rest[2], 0.1);
      near(wide[2] - wide[1], 2, 0.1);
      await ctx.close();
    }
  });
  test('reduced motion and "stop animations": the same, nothing runs', async ({ browser }) => {
    for (const o of [{ reduced: true }, { stopped: true }]) {
      const { ctx, page } = await open(browser, '/', o);
      await place(page, T, 1);
      const a = await state(page);
      expect(a.line).toBe('none');
      expect(a.dots.every((d) => d === 'none')).toBe(true);
      expect(a.texts.every((x) => x === '1')).toBe(true);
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
    test(`${name}: the closing panel takes the shared entrance, and one dot and one teal circle are always in view on their rings`, async ({ browser }) => {
      const { ctx, page } = await open(browser, '/', { viewport: vp });
      await page_waitFor(page);
      expect(await css(page, '[data-cta-panel]', 'opacity')).toBe('0');
      expect(await css(page, '[data-cta-panel] .title', 'opacity')).toBe('0');
      await place(page, '[data-cta-panel]', 0.2);
      await page.waitForFunction(() => document.querySelector('[data-cta-panel]')!.classList.contains('in'));
      const panel = await timing(page, '[data-cta-panel]', 0, 'v2-reveal');
      expect(panel).toMatchObject({ duration: 800, easing: EASE });
      // Its copy is part of the same sequence: the panel's background first, then its elements 250ms and then 150ms apart (#70).
      await page.waitForFunction(() => document.querySelector('[data-cta-panel] .title')!.classList.contains('in'));
      const kids = (await entrances(page, '[data-cta-panel] > :not(.decor, .sr-only)')).filter((x) => x !== null);
      expect(kids.length).toBeGreaterThan(0);
      expect(kids[0]!.delay - panel!.delay).toBeGreaterThanOrEqual(240);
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

  test('the map has no wipe: it comes in like any other element (800ms, rising 24px) and is never clipped', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    const map = '[data-duet="loc.map"]';
    expect(await css(page, map, 'clip-path')).toBe('none');
    await page.evaluate((m) => document.querySelector(m)!.scrollIntoView({ block: 'center', behavior: 'instant' }), map);
    await page.waitForFunction((m) => document.querySelector(m)!.getAnimations().length > 0, map);
    expect(await timing(page, map, 0, 'v2-reveal')).toMatchObject({ duration: 800, easing: EASE });
    expect(await page.evaluate((m) => document.querySelector(m)!.getAnimations().filter((a) => (a as CSSAnimation).animationName !== 'v2-reveal').length, map)).toBe(0);
    for (const t of [0, 400]) {
      await page.evaluate(([m, ms]) => { const a = document.querySelector(m as string)!.getAnimations()[0]; a.pause(); a.currentTime = (ms as number) + Number(a.effect!.getTiming().delay); }, [map, t] as const);
      expect(await css(page, map, 'clip-path'), `at ${t}ms`).toBe('none');
    }
    await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
    await finishAll(page);
    expect(await css(page, map, 'opacity')).toBe('1');
    await ctx.close();
  });

  for (const route of ['/', '/about/']) {
    test(`${route}: the closing panel does not grow as it scrolls in; it keeps its size and its loops`, async ({ browser }) => {
      const { ctx, page } = await open(browser, route);
      await page_waitFor(page);
      const panel = '[data-cta-panel]';
      const w = await page.evaluate((s) => (document.querySelector(s) as HTMLElement).offsetWidth, panel);
      // Before it enters, while it enters and when it is in: always its full width, never scaled.
      for (const f of [1, 0.75, 0.3]) {
        await place(page, panel, f);
        near((await box(page, panel)).w, w, 0.5);
        const m = await matrix(page, panel);
        expect([m.sx, m.sy], `at ${f}`).toEqual([1, 1]);
        expect(await css(page, panel, 'scale'), `at ${f}`).toBe('none');
        // The only keyframes on the panel itself are the entrance's (opacity, translate).
        const props = await page.evaluate((s) => document.querySelector(s)!.getAnimations().flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k))).filter((k) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity', 'translate'].includes(k)), panel);
        expect(props).toEqual([]);
      }
      expect(await page.evaluate((s) => document.querySelectorAll(`${s} .decor > .dot`).length > 0 && document.querySelector(s)!.getAnimations({ subtree: true }).some((a) => a.effect?.getTiming().iterations === Infinity), panel), 'its loops stay').toBe(true);
      await ctx.close();
      const r = await open(browser, route, { reduced: true });
      await place(r.page, panel, 1);
      expect(await css(r.page, panel, 'transform')).toBe('none');
      expect(await r.page.evaluate(() => document.getAnimations().length)).toBe(0);
      await r.ctx.close();
    });
  }
});

test.describe('section entrance (#70)', () => {
  /** Sections whose parts are known to be few and flat: the home About (a background and its elements) and the closing panel. */
  const about = '[data-duet="about.panel"]';
  /** Starts of the background and the elements inside it, in page order, right after it has entered. */
  const sequence = (page: Page, sec: string) => page.evaluate((s) => {
    const bg = document.querySelector(s)!;
    const els = [bg, ...Array.from(bg.querySelectorAll('[data-seq], [data-reveal], [data-reveal-kids] > :not([data-reveal-kids]:not([data-seq]))'))];
    return els.flatMap((e) => { const a = e.getAnimations().find((x) => (x as CSSAnimation).animationName === 'v2-reveal'); return a ? [{ delay: Number(a.effect!.getTiming().delay), duration: Number(a.effect!.getTiming().duration), easing: (a.effect as KeyframeEffect).getKeyframes()[0].easing as string }] : []; });
  }, sec);

  for (const [name, vp] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
    test(`${name}: a section's background fades in and rises 24px, then its elements follow, 250ms later and 150ms apart (800ms each)`, async ({ browser }) => {
      const { ctx, page } = await openWaiting(browser, '/', { viewport: vp }, about);
      expect(await css(page, about, 'opacity')).toBe('0'); // waiting below the fold
      await place(page, about, 0.05);
      await page.waitForFunction((s) => document.querySelector(s)!.classList.contains('in'), about);
      const seq = await sequence(page, about);
      expect(seq.length, 'a background and at least two elements').toBeGreaterThanOrEqual(3);
      for (const x of seq) expect(x).toMatchObject({ duration: 800, easing: EASE });
      near(seq[1].delay - seq[0].delay, 250, 3);
      for (let i = 2; i < seq.length; i++) near(seq[i].delay - seq[i - 1].delay, 150, 3);
      // It starts hidden and 24px low, ends in place.
      await page.evaluate((s) => document.querySelector(s)!.getAnimations().forEach((a) => { a.pause(); a.currentTime = Number(a.effect!.getTiming().delay); }), about);
      expect(await css(page, about, 'opacity')).toBe('0');
      near(await lift(page, about), 24, 0.05);
      await page.evaluate(() => document.getAnimations().forEach((a) => a.play()));
      await finishAll(page);
      expect(await css(page, about, 'opacity')).toBe('1');
      expect(await lift(page, about)).toBe(0);
      expect(await page.evaluate((s) => document.querySelector(s)!.classList.contains('done'), about)).toBe(true);
      await ctx.close();
    });
  }

  test('it plays once: scrolling away and back does not repeat it', async ({ browser }) => {
    const { ctx, page } = await open(browser, '/');
    await page_waitFor(page);
    await place(page, about, 0.05);
    await page.waitForFunction((s) => document.querySelector(s)!.classList.contains('done') && !document.querySelector(`${s} [data-reveal]:not(.done)`), about, { timeout: 8000 });
    await scrollBy(page, 0);
    await place(page, about, 0.05);
    expect(await css(page, about, 'opacity')).toBe('1');
    expect(await page.evaluate((s) => document.querySelector(s)!.getAnimations().length, about)).toBe(0);
    await ctx.close();
  });

  test('a fast scroll past a section shows it at once, with no queue', async ({ browser }) => {
    const { ctx, page } = await openWaiting(browser, '/', {}, about);
    await scrollBy(page, await page.evaluate(() => document.documentElement.scrollHeight)); // straight to the footer
    await page.waitForFunction((s) => document.querySelector(s)!.classList.contains('in'), about);
    const seq = await sequence(page, about);
    for (const x of seq) expect(x.delay, 'passed sections do not wait their turn').toBe(0);
    await finishAll(page);
    for (const s of [about, `${about} [data-reveal]`]) expect(await css(page, s, 'opacity')).toBe('1');
    await ctx.close();
  });

  test('every revealed block has a box, so it can move (no display: contents)', async ({ browser }) => {
    for (const viewport of [DESKTOP, PHONE]) {
      for (const route of ['/', '/about/', '/services/', '/appointment/']) {
        const { ctx, page } = await open(browser, route, { viewport });
        const boxless = await page.evaluate((r) => Array.from(document.querySelectorAll(r)).filter((e) => getComputedStyle(e).display === 'contents').map((e) => e.getAttribute('data-duet')), REVEAL);
        expect(boxless, `${route} ${viewport.width}`).toEqual([]);
        await ctx.close();
      }
    }
  });

  test('inner page top: whatever sits at the top of the page comes in on load, in page order', async ({ browser }) => {
    // How finely the head is split into elements is the page's business (it is being made finer), so this only asks that every
    // revealed element in the first screen enters on its own and ends visible and in place.
    const { ctx, page } = await open(browser, '/about/');
    await page_waitFor(page);
    const top = await page.evaluate((r) => Array.from(document.querySelectorAll('main ' + r)).filter((e) => e.getBoundingClientRect().top < innerHeight * 0.8 && e.getBoundingClientRect().height > 0).length, REVEAL);
    expect(top).toBeGreaterThan(1);
    await page.waitForFunction((n) => document.querySelectorAll('main [data-reveal].in, main [data-reveal-kids] > .in, main [data-seq].in').length >= (n as number), top);
    await finishAll(page);
    const hidden = await page.evaluate((r) => Array.from(document.querySelectorAll('main ' + r)).filter((e) => e.getBoundingClientRect().top < innerHeight * 0.8 && e.getBoundingClientRect().height > 0 && (getComputedStyle(e).opacity !== '1' || getComputedStyle(e).translate !== 'none')).map((e) => e.getAttribute('data-duet') ?? e.tagName), REVEAL);
    expect(hidden).toEqual([]);
    await ctx.close();
  });

  test('footer: its elements come in at the end of the page', async ({ browser }) => {
    const { ctx, page } = await openWaiting(browser, '/about/', {}, 'footer [data-reveal-kids] > *');
    expect(await css(page, 'footer [data-reveal-kids] > *', 'opacity')).toBe('0');
    await scrollBy(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await page.waitForFunction(() => { const k = document.querySelectorAll('footer [data-reveal-kids] > *'); return k.length > 0 && Array.from(k).every((e) => e.classList.contains('in')); });
    await finishAll(page);
    const n = await page.evaluate(() => document.querySelectorAll('footer [data-reveal-kids] > *').length);
    for (let i = 0; i < n; i++) expect(await css(page, 'footer [data-reveal-kids] > *', 'opacity', i)).toBe('1');
    await ctx.close();
  });

  test('one entrance per container: a revealed element holds another only inside a [data-seq] background or as a figure', async ({ browser }) => {
    // Allowed: the background ([data-seq]) holds the elements that follow it, and a figure (`.fig`, which is its own element) may sit
    // inside one. Not allowed: an element that enters on its own and holds another element that also enters on its own.
    for (const route of ['/', '/about/', '/services/', '/appointment/', '/surgery/tonsils/']) {
      const { ctx, page } = await open(browser, route);
      const nested = await page.evaluate((r) => {
        const all = new Set(Array.from(document.querySelectorAll(r)));
        return Array.from(all).flatMap((e) => {
          const parent = e.parentElement!.closest(r);
          if (!parent || !all.has(parent)) return [];
          if (parent.hasAttribute('data-seq') || e.classList.contains('fig')) return [];
          return [`${parent.getAttribute('data-duet')} > ${e.getAttribute('data-duet')}`];
        });
      }, REVEAL);
      expect(nested, route).toEqual([]);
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
    expect(await css(page, STEP_PARTS, 'opacity', 9)).toBe('1');
    await ctx.close();
  });
});
