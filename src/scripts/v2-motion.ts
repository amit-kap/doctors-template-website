/**
 * v2 motion (T57): the small script behind src/styles/v2/motion.css. Vanilla, no libraries.
 * It only runs when the page head set `html.v2-motion` (motion allowed); the CSS holds the hidden starting
 * states, this script moves them to the final state as the page scrolls. Every effect checks `on()` so the
 * accessibility panel's "stop animations" returns the page to its final state at once.
 */
const root = document.documentElement;
const allowed = matchMedia('(prefers-reduced-motion: no-preference)');
const on = () => root.classList.contains('v2-motion') && !root.hasAttribute('data-a11y-motion') && allowed.matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $$ = <T extends Element = HTMLElement>(sel: string) => Array.from(document.querySelectorAll<T>(sel));

if (root.classList.contains('v2-motion') && allowed.matches) {
  root.setAttribute('data-v2-ready', '');

  /* ---- Scroll-linked progress: --p from 0 (top edge at `from` of the viewport) to 1 (top edge at `to`). ---- */
  type Scrub = { el: HTMLElement; from: number; to: number; apply?: (p: number) => void };
  const scrubs: Scrub[] = [];
  const visits: (() => void)[] = [];
  const scrub = (el: HTMLElement | null, from: number, to: number, apply?: (p: number) => void) => { if (el) scrubs.push({ el, from, to, apply }); };
  const progress = (el: Element, from: number, to: number) => {
    const vh = innerHeight;
    return clamp((vh * from - el.getBoundingClientRect().top) / (vh * (from - to)));
  };

  /* About statement: wrap each word, keep the original spaces. */
  $$('[data-words]').forEach((p) => {
    const words: HTMLElement[] = [];
    const walk = (node: Node) => {
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          (c.textContent ?? '').split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part; s.style.setProperty('--k', String(words.length));
            words.push(s); frag.append(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === Node.ELEMENT_NODE) walk(c);
      });
    };
    walk(p);
    p.style.setProperty('--n', String(words.length));
    scrub(p, 0.9, 0.3, (v) => p.style.setProperty('--p', String(v)));
  });

  /* Figure loops (T65): they pause while their figure is off screen. */
  const loops = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-off', !e.isIntersecting)));
  $$('[data-orbit-motion], [data-cta-panel]').forEach((f) => loops.observe(f));

  /* ---- Section reveal (Amit, 2026-12-15): the background, then its elements one after another from top to bottom. ---- */
  const AFTER_BACKGROUND = 250, BETWEEN = 150;
  const free = new Map<Element, number>(); // per section (and visit step): when its next element may start
  const pending = new Set<HTMLElement>();
  const reveal = (entries: IntersectionObserverEntry[], io: IntersectionObserver) => {
    // An element with no box yet (first layout not done) is not "on screen": wait for the next change.
    const entering = entries.filter((e) => e.boundingClientRect.height > 0 && (e.isIntersecting || e.boundingClientRect.top < 0));
    // Page order, which reads top to bottom in every section. In a visit step and an inner page's top the drawn order differs by screen, so the highest goes first.
    entering.sort((a, b) => {
      const box = a.target.closest('[data-step], header');
      const byTop = box && box === b.target.closest('[data-step], header') ? Math.round(a.boundingClientRect.top - b.boundingClientRect.top) : 0;
      return byTop || (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    });
    let turn = 0; // sections that enter together play one after another
    entering.forEach((e) => {
      const el = e.target as HTMLElement;
      io.unobserve(el); pending.delete(el);
      const sec = el.closest('[data-step], section, header, footer') ?? document.body; // each visit step has its own sequence
      const now = performance.now();
      // Already scrolled past (a jump down the page): comes in at once.
      const start = e.isIntersecting ? Math.max(now, free.get(sec) ?? 0, turn) : now;
      if (e.isIntersecting) { turn = start + (el.hasAttribute('data-seq') ? AFTER_BACKGROUND : BETWEEN); free.set(sec, turn); }
      el.style.animationDelay = `${Math.round(start - now)}ms`;
      el.addEventListener('animationend', function end(ev) {
        if (ev.target !== el || ev.animationName !== 'v2-reveal') return;
        el.removeEventListener('animationend', end);
        el.classList.add('done'); el.style.animationDelay = '';
        queue(); // the visit path measures badges and photos that have just settled
      });
      el.classList.add('in');
    });
    // A fast scroll can pass an element between two frames, without the observer seeing it: show those at once.
    if (entering.length) pending.forEach((el) => { if (el.offsetHeight > 0 && el.getBoundingClientRect().bottom < 0) { pending.delete(el); el.classList.add('in', 'done'); } });
  };
  const io = new IntersectionObserver(reveal, { rootMargin: '0px 0px -12% 0px' });
  const ioEnd = new IntersectionObserver(reveal); // the footer ends the page, so it cannot rise past a margin
  $$('[data-seq], [data-reveal], [data-reveal-kids] > :not([data-reveal-kids]:not([data-seq])), [data-cta-panel] > :not(.decor, .sr-only)').forEach((el) => { pending.add(el); (el.closest('footer') ? ioEnd : io).observe(el); });

  /* ---- Visit path: the dotted line fills and the marker travels with the scroll. ---- */
  type Mode = { svg: SVGSVGElement; path: SVGPathElement; vbY: number; vbH: number; endX: number; endY: number; total: number; clip: SVGRectElement; cap?: boolean };
  $$('[data-visit]').forEach((visit) => {
    const stage = visit.querySelector<HTMLElement>('.stage');
    const marker = visit.querySelector<HTMLElement>('[data-marker]');
    const steps = Array.from(visit.querySelectorAll<HTMLElement>('[data-step]'));
    const wide = visit.querySelector<SVGSVGElement>('.path-d');
    const narrow = visit.querySelector<SVGSVGElement>('.col svg.progress');
    if (!stage || !marker || !wide || !narrow) return;
    const NS = 'http://www.w3.org/2000/svg';
    const drawn = steps.map((s) => s.dataset.state ?? 'upcoming');
    let n = 0;
    const setup = (svg: SVGSVGElement, trackPath: SVGPathElement, cap: boolean): Mode | null => {
      const path = svg.querySelector<SVGPathElement>('.progress, path:not(.track)') ?? svg.querySelector('path');
      if (!path) return null;
      const vb = svg.viewBox.baseVal;
      const end = path.getPointAtLength(path.getTotalLength());
      path.setAttribute('d', trackPath.getAttribute('d') ?? '');
      const clip = document.createElementNS(NS, 'rect');
      clip.setAttribute('x', String(vb.x)); clip.setAttribute('y', String(vb.y)); clip.setAttribute('width', String(vb.width)); clip.setAttribute('height', String(end.y - vb.y));
      const cp = document.createElementNS(NS, 'clipPath');
      cp.id = `v2-visit-clip-${n++}`; cp.append(clip);
      svg.prepend(cp);
      path.setAttribute('clip-path', `url(#${cp.id})`);
      return { svg, path, vbY: vb.y, vbH: vb.height, endX: end.x, endY: end.y, total: path.getTotalLength(), clip, cap };
    };
    const wideTrack = wide.querySelector<SVGPathElement>('.track');
    const narrowTrack = visit.querySelector<SVGPathElement>('.col svg.track path');
    if (!wideTrack || !narrowTrack) return;
    const modes = { wide: setup(wide, wideTrack, false), narrow: setup(narrow, narrowTrack, true) };
    const desktop = matchMedia('(min-width: 64rem)');

    const reset = (m: Mode | null) => { if (m) m.clip.setAttribute('height', String(m.endY - m.vbY)); };
    /* Where the path's progress is drawn (0 to 1), and when it was last drawn: the marker glides to the scroll's position. */
    let cur: number | null = null;
    let last = 0;
    const update = () => {
      const m = desktop.matches ? modes.wide : modes.narrow;
      if (!on() || !m) {
        marker.style.transform = '';
        reset(modes.wide); reset(modes.narrow);
        steps.forEach((s, i) => { s.dataset.state = drawn[i]; });
        cur = null;
        return;
      }
      const r = m.svg.getBoundingClientRect();
      const k = r.height / m.vbH;
      const vpY = (y: number) => r.top + (y - m.vbY) * k;
      const stageBottom = stage.getBoundingClientRect().bottom;
      const top = vpY(m.path.getPointAtLength(0).y);
      const bottom = Math.min(vpY(m.path.getPointAtLength(m.total).y), m.cap ? stageBottom - 8 : Infinity);
      // The marker starts when the path's top is 85% down the screen and ends when the path's end is 60% down (the closing text and button in view under it), so it starts
      // sooner and covers the path over a longer scroll; it also eases to its place instead of jumping (Amit, 2026-12-15).
      const goal = clamp((innerHeight * 0.85 - top) / (bottom - top + innerHeight * 0.25));
      const now = performance.now();
      const away = bottom < 0 || top > innerHeight;
      if (cur === null || away || Math.abs(goal - cur) < 0.0005) cur = goal;
      else { cur += (goal - cur) * (1 - Math.exp(-Math.min(now - last, 32) / 250)); queue(); }
      last = now;
      const target = top + (bottom - top) * cur;
      let lo = 0, hi = m.total;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (vpY(m.path.getPointAtLength(mid).y) < target) lo = mid; else hi = mid; }
      const pt = m.path.getPointAtLength(hi);
      m.clip.setAttribute('height', String(Math.max(0, pt.y - m.vbY)));
      marker.style.transform = `translate(${(pt.x - m.endX) * k}px, ${(pt.y - m.endY) * k}px)`;
      steps.forEach((s) => {
        const b = s.querySelector('.badge')!.getBoundingClientRect();
        const done = target > b.top + b.height / 2 + 0.5;
        s.dataset.state = done ? 'done' : 'upcoming';
        // The photo opens in a circle from its badge, once the marker is there and the photo is well on screen.
        const photo = s.querySelector<HTMLElement>('.photo')!;
        const p = photo.getBoundingClientRect();
        const bx = b.left + b.width / 2 - p.left, by = b.top + b.height / 2 - p.top;
        photo.style.setProperty('--bx', `${bx}px`);
        photo.style.setProperty('--by', `${by}px`);
        photo.style.setProperty('--br', `${Math.ceil(Math.hypot(Math.max(bx, p.width - bx), Math.max(by, p.height - by)))}px`);
        s.toggleAttribute('data-shown', done && p.top + p.height / 2 < innerHeight * 0.85);
      });
    };
    visits.push(update);
  });

  /* ---- One frame loop for everything scroll-linked. ---- */
  let queued = false;
  const frame = () => {
    queued = false;
    if (on()) scrubs.forEach((s) => s.apply?.(progress(s.el, s.from, s.to)));
    visits.forEach((f) => f());
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  allowed.addEventListener('change', queue);
  new MutationObserver(queue).observe(root, { attributes: true, attributeFilter: ['data-a11y-motion', 'style'] });
  frame();

  /* ---- FAQ: the answer eases open and closed (300ms). Native <details> stays the base. ---- */
  $$('[data-faq]').forEach((faq) => {
    /* Items that share a `name` open one at a time. The browser would shut the open one at once, so the script takes the names
       over and closes it with the same easing (also when find-in-page opens an item). */
    const closers = new Map<HTMLDetailsElement, () => void>();
    const closeOthers = (d: HTMLDetailsElement) => { if (d.dataset.group) closers.forEach((close, o) => { if (o !== d && o.dataset.group === d.dataset.group) close(); }); };
    faq.querySelectorAll<HTMLDetailsElement>('details[name]').forEach((d) => { d.dataset.group = d.name; d.removeAttribute('name'); });
    faq.querySelectorAll<HTMLDetailsElement>('details').forEach((d) => {
      const summary = d.querySelector('summary');
      const body = Array.from(d.children).find((c) => c !== summary) as HTMLElement | undefined;
      if (!summary || !body) return;
      let anim: Animation | undefined;
      let closing = false;
      const setClosing = (v: boolean) => { closing = v; d.toggleAttribute('data-closing', v); };
      /* Height, the gap above and opacity move together; a reversed click carries on from where they are. */
      type Frame = { height: string; marginTop: string; opacity: string };
      const SHUT: Frame = { height: '0px', marginTop: '0px', opacity: '0' };
      const look = (): Frame => { const c = getComputedStyle(body); return { height: `${body.getBoundingClientRect().height}px`, marginTop: c.marginTop, opacity: c.opacity }; };
      const stop = () => { const a = anim; anim = undefined; a?.cancel(); };
      const run = (from: Frame, to: Frame, done?: () => void) => {
        body.style.overflow = 'hidden';
        // Holds its last frame until `done` has run: the finish event can come a frame late, and a closing answer would flash open.
        const a = body.animate([from, to] as unknown as Keyframe[], { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
        anim = a;
        a.onfinish = () => { if (anim !== a) return; anim = undefined; done?.(); a.cancel(); body.style.overflow = ''; };
      };
      const close = () => {
        if (!d.open || closing) return;
        if (!on()) { d.open = false; return; }
        const from = look();
        stop();
        setClosing(true);
        run(from, SHUT, () => { d.open = false; setClosing(false); });
      };
      closers.set(d, close);
      d.addEventListener('toggle', () => { if (d.open && !closing) closeOthers(d); });
      summary.addEventListener('click', (e) => {
        if (!on()) return;
        e.preventDefault();
        if (d.open && !closing) { close(); return; }
        const from = anim ? look() : SHUT;
        stop();
        setClosing(false);
        d.open = true;
        run(from, look());
        closeOthers(d);
      });
    });
  });
}
