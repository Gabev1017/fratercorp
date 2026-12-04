/* ---------- Depth: 3D scroll layer (2026-11-30). Kill switch: ?d3=0 ----------
   The motion itself lives in site-3d.css as scroll-driven animations (animation-timeline: view()), which run on the
   compositor in Chrome/Edge and Safari 26+: no scroll listeners, no layout work per frame. This file only
   1. tags elements (MAP below: selector -> motion), so index.html stays untouched by other edits,
   2. adds the floating depth layer behind the page,
   3. drives the SAME keyframes in browsers without scroll timelines (Firefox, older Safari): each CSS animation is
      paused and its currentTime set from one rAF pass over the elements that are on screen,
   4. tilts glass cards toward the pointer on desktop.
   Nothing runs with prefers-reduced-motion. Animations use the individual translate/rotate/scale properties, so they
   stack with the transforms site.js and site.css already set (reveals, hover lift, hero window). */
(() => {
  'use strict';
  const root = document.documentElement;
  const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  if (mq('(prefers-reduced-motion: reduce)')) return;
  try { if (/[?&]d3=0(&|$)/.test(location.search)) { root.classList.add('d3-off'); return; } } catch (e) { /* no location: carry on */ }

  const MAP = [
    ['.fw-hero-copy', 'recede'],
    ['.fw-head', 'drift'],
    ['.fw-steps', 'stage'], ['.fw-step', 'rise'],
    ['.fw-bento', 'stage'], ['.fw-tile', 'rise'],
    ['.fw-cats', 'stage'], ['.fw-cat', 'rise'],
    ['.fw-books', 'stage'], ['.fw-book', 'rise'],
    ['.fw-groups', 'lift'],
    ['.fw-film .container', 'stage'], ['.fw-film-frame', 'lift'],
    ['.fw-pricing', 'stage'], ['.fw-plan', 'rise'],
    ['.fw-final .container', 'stage'], ['.fw-final-in', 'lift'],
  ];
  const TILT = '.fw-tile, .fw-plan, .fw-book';

  /* lazy (native scroll timelines only): tagging every card at load restyled ~60 animated glass panes in one long task on phones
     (2026-11-30 audit). Each element is tagged when it comes within a screen and a half of the viewport instead, before it can be
     seen, so it still starts from its "before" pose. */
  const tag = (lazy) => {
    const io = lazy && 'IntersectionObserver' in window
      ? new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const t = e.target; io.unobserve(t);
          if (t.dataset.d3Mode === 'stage') t.setAttribute('data-d3-stage', ''); else if (!t.hasAttribute('data-d3')) t.setAttribute('data-d3', t.dataset.d3Mode);
          delete t.dataset.d3Mode; }), { rootMargin: '150% 0px' })
      : null;
    for (const [sel, mode] of MAP) document.querySelectorAll(sel).forEach((el) => {
      if (io) { if (!el.hasAttribute('data-d3')) { el.dataset.d3Mode = mode; io.observe(el); } return; }
      if (mode === 'stage') { el.setAttribute('data-d3-stage', ''); return; }
      if (!el.hasAttribute('data-d3')) el.setAttribute('data-d3', mode);
    });
    /* alternate the swing direction across a row so cards fan in from both sides */
    for (const [sel, mode] of MAP) if (mode === 'stage') document.querySelectorAll(sel).forEach((st) => {
      let i = 0; for (const c of st.children) if (c.getAttribute('data-d3') === 'rise' || c.dataset.d3Mode === 'rise') c.style.setProperty('--d3-side', (i++ % 2) ? '1' : '-1');
    });
    if (!document.querySelector('.d3-orbs')) {
      const o = document.createElement('div'); o.className = 'd3-orbs'; o.setAttribute('aria-hidden', 'true');
      o.innerHTML = '<i data-d3="orb"></i><i data-d3="orb"></i><i data-d3="orb"></i>'; document.body.prepend(o);
    }
  };

  /* ---- fallback scrubbing (no scroll timelines) ---- */
  const RANGE = { rise: [0, 0.4], lift: [0, 0.5], drift: [0, 1] }; /* fractions of "cover", matching site-3d.css */
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const fallback = () => {
    root.classList.add('d3-js');
    const els = [...document.querySelectorAll('[data-d3]')];
    const live = new Set(els.filter((e) => e.getAttribute('data-d3') === 'orb'));
    let raf = 0;
    const cache = new Map();
    const anim = (el) => {
      let a = cache.get(el);
      if (!a && el.getAnimations) { a = el.getAnimations().find((x) => String(x.animationName || '').startsWith('d3-')); if (a && a.timeline === document.timeline) { a.pause(); cache.set(el, a); } else a = null; }
      return a;
    };
    const paint = () => {
      raf = 0; const vh = innerHeight; const max = Math.max(1, root.scrollHeight - vh);
      for (const el of live) {
        const mode = el.getAttribute('data-d3'); let p;
        if (mode === 'orb') p = scrollY / max;
        else {
          const r = el.getBoundingClientRect();
          if (mode === 'recede') p = -r.top / Math.max(1, r.height);
          else { const [a, b] = RANGE[mode] || RANGE.rise; p = ((vh - r.top) / (vh + r.height) - a) / (b - a); }
        }
        const a = anim(el); if (a) a.currentTime = clamp(p) * 1000; /* the CSS animation is 1s long and paused */
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
    if ('IntersectionObserver' in window) {
      /* an element leaving the screen gets one last paint, so it settles at its end state */
      const io = new IntersectionObserver((es) => { es.forEach((e) => live.add(e.target)); paint(); es.forEach((e) => { if (!e.isIntersecting) live.delete(e.target); }); }, { rootMargin: '25% 0px' });
      els.forEach((e) => { if (e.getAttribute('data-d3') !== 'orb') io.observe(e); });
    } else els.forEach((e) => live.add(e));
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick, { passive: true });
    paint();
  };

  /* ---- pointer tilt (desktop, fine pointer) ---- */
  const tilt = () => {
    if (!mq('(hover: hover) and (pointer: fine)') || innerWidth < 961) return;
    root.classList.add('d3-tilt');
    let raf = 0, ev = null, cur = null;
    const reset = (el) => { el.style.removeProperty('--d3-rx'); el.style.removeProperty('--d3-ry'); };
    const paint = () => {
      raf = 0; const host = ev && ev.target && ev.target.closest ? ev.target.closest(TILT) : null;
      if (cur && cur !== host) reset(cur);
      cur = host; if (!host) return;
      const r = host.getBoundingClientRect(); if (!r.width) return;
      const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      host.style.setProperty('--d3-rx', (-y * 7).toFixed(2) + 'deg'); host.style.setProperty('--d3-ry', (x * 9).toFixed(2) + 'deg');
    };
    document.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ev = e; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    root.addEventListener('mouseleave', () => { if (cur) { reset(cur); cur = null; } });
  };

  const init = () => {
    const native = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
    tag(native);
    if (!native) fallback();
    tilt();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
