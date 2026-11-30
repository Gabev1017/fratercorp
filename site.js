/* FraterCorp marketing site (v5): real-screen hero, scroll gallery, reveals, integration globe.
   No dependencies. Every animation pauses offscreen / in hidden tabs and respects prefers-reduced-motion. */(() => {
  'use strict';

  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = RM.matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const lin = (p) => p;
  const seg = (t, a, b, f = ease) => f(clamp((t - a) / (b - a)));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const money = (n, d = 0) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const visHooks = [];
  document.addEventListener('visibilitychange', () => visHooks.forEach((f) => f()));
  const motionHooks = [];
  RM.addEventListener('change', (e) => { reduced = e.matches; motionHooks.forEach((f) => f()); });

  // rAF loop that only runs while started; dt is clamped so a backgrounded frame never jumps.
  function Loop(step) {
    let raf = 0, last = 0, on = false;
    const tick = (now) => { if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); if (on) raf = requestAnimationFrame(tick); };
    return {
      start() { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(tick); },
      stop() { on = false; cancelAnimationFrame(raf); },
      get on() { return on; },
    };
  }
  function inView(el, cb, threshold = 0.1) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold }).observe(el);
  }

  /* =====================================================================
     0. PHOTOS + HEADER
     Photo slots ([data-photo]) show /img/<name>.jpg only when the name is listed in
     /img/manifest.json, so a missing file never causes a 404. Until then the CSS fallback scene shows.
     ===================================================================== */
  const WEBP = (() => { try { return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch { return false; } })();
  function photos() {
    const slots = $$('[data-photo]'); if (!slots.length || !window.fetch) return;
    fetch('/img/manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((m) => {
      const list = new Set((m && Array.isArray(m.photos) ? m.photos : []).map(String));
      slots.forEach((el) => {
        const name = el.dataset.photo; if (!list.has(name)) return;
        const img = new Image(); // WebP first (a third of the bytes), the .jpg when the browser or the file says no
        img.onload = () => el.classList.add('has-photo');
        img.onerror = () => { if (/\.webp$/.test(img.src)) img.src = '/img/' + name + '.jpg'; };
        img.src = '/img/' + name + (WEBP ? '.webp' : '.jpg');
      });
    }).catch(() => {});
  }
  function header() {
    const nav = $('#siteNav'); if (!nav) return;
    let raf = 0;
    const set = () => { raf = 0; nav.classList.toggle('at-top', window.scrollY < 24); };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(set); }, { passive: true });
    set();
  }

  /* =====================================================================
     3. INTEGRATION HUB: rotating wireframe globe on canvas
     ===================================================================== */
  function hub() {
    const cv = $('#hubCanvas'); if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const D2R = Math.PI / 180;
    const nodes = [
      { n: 'Amazon', l: 'a', c: '#ff9900', fg: '#1a1300', lat: 28, lon: 10 },
      { n: 'Shopify', l: 'S', c: '#5e8e3e', lat: -22, lon: 55 },
      { n: 'eBay', l: 'e', c: '#e53238', lat: 42, lon: 100 },
      { n: 'Walmart', l: 'W', c: '#0071ce', lat: -38, lon: 145 },
      { n: 'WooCommerce', l: 'W', c: '#7f54b3', lat: 14, lon: 190 },
      { n: 'Etsy', l: 'E', c: '#f1641e', lat: -12, lon: 235 },
      { n: 'TikTok Shop', l: 'T', c: '#fe2c55', lat: 46, lon: 280 },
      { n: 'Mercado Libre', l: 'M', c: '#ffe600', fg: '#2d3277', lat: -42, lon: 325 },
    ].map((o) => {
      const la = o.lat * D2R, lo = o.lon * D2R;
      const v = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
      // tangent for a curved link: cross(v, up) normalised
      let tg = [-v[2], 0, v[0]]; const m = Math.hypot(...tg) || 1; tg = tg.map((x) => x / m);
      const ctrl = v.map((x, i) => x * 0.55 + tg[i] * 0.32);
      return { ...o, v, ctrl, pulse: 0 };
    });
    const rings = [];
    for (const lat of [-60, -30, 0, 30, 60]) { const pts = []; for (let i = 0; i <= 72; i++) { const lo = (i / 72) * Math.PI * 2, la = lat * D2R; pts.push([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]); } rings.push(pts); }
    for (let k = 0; k < 6; k++) { const lo = k * 30 * D2R, pts = []; for (let i = 0; i <= 48; i++) { const la = -Math.PI / 2 + (i / 48) * Math.PI; pts.push([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]); } rings.push(pts); }
    const bez = (nd, u) => nd.v.map((x, i) => 2 * (1 - u) * u * nd.ctrl[i] + u * u * x);

    let col = {}, W = 0, H = 0, dpr = 1, yaw = 0.6, pitch = 0.32, pitchT = 0.32, BASE = 0.22, vel = BASE;
    let packets = [], acc = 0, nextSpawn = 0.2, corePulse = 0, time = 0, dragging = false, lastX = 0, lastT = 0, visible = false;
    const readColors = () => {
      const cs = getComputedStyle(cv), g = (n) => cs.getPropertyValue(n).trim();
      col = { brand: g('--brand') || '#5b4bdb', ok: g('--ok') || '#13865a', text: g('--text') || '#161a26', muted: g('--muted') || '#646b80', surface: g('--surface') || '#fff', accent: g('--accent-2') || '#c08347' };
    };
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };
    const seedStatic = () => { packets = nodes.flatMap((_, i) => [{ i, out: i % 2 === 1, u: 0.35 + (i % 3) * 0.18, sp: 0 }]); };

    function draw(dt) {
      if (!W || !H) return;
      time += dt;
      if (!dragging) vel += (BASE - vel) * Math.min(1, dt * 1.2);
      yaw += vel * dt; pitch += (pitchT - pitch) * Math.min(1, dt * 3);
      corePulse = Math.max(0, corePulse - dt * 2.2);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const R = Math.min(W, H) * 0.34, cx = W / 2, cy = H / 2 - H * 0.02, DST = 3.4;
      const P = (p) => { const x1 = p[0] * cyw - p[2] * syw, z1 = p[0] * syw + p[2] * cyw; const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp; const s = DST / (DST - z2); return [cx + x1 * R * s, cy - y2 * R * s, z2, s]; };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

      // halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.35);
      halo.addColorStop(0, col.brand); halo.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.12; ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      // wireframe, back then front
      const back = new Path2D(), front = new Path2D();
      for (const ring of rings) {
        let prev = P(ring[0]);
        for (let i = 1; i < ring.length; i++) { const p = P(ring[i]); const path = prev[2] + p[2] > 0 ? front : back; path.moveTo(prev[0], prev[1]); path.lineTo(p[0], p[1]); prev = p; }
      }
      ctx.lineWidth = 1; ctx.strokeStyle = col.muted;
      ctx.globalAlpha = 0.1; ctx.stroke(back); ctx.globalAlpha = 0.26; ctx.stroke(front);

      // links
      const np = nodes.map((nd) => P(nd.v));
      nodes.forEach((nd, i) => {
        ctx.beginPath();
        for (let k = 0; k <= 20; k++) { const q = P(bez(nd, k / 20)); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
        ctx.globalAlpha = 0.16 + 0.34 * ((np[i][2] + 1) / 2); ctx.strokeStyle = col.brand; ctx.lineWidth = 1.3; ctx.stroke();
      });

      // packets
      if (!reduced) {
        acc += dt;
        if (acc > nextSpawn && packets.length < 40) { acc = 0; nextSpawn = 0.14 + Math.random() * 0.28; packets.push({ i: (Math.random() * nodes.length) | 0, out: Math.random() < 0.42, u: 0, sp: 0.42 + Math.random() * 0.3 }); }
        packets.forEach((pk) => { pk.u += pk.sp * dt; });
        packets = packets.filter((pk) => { if (pk.u < 1) return true; if (pk.out) nodes[pk.i].pulse = 1; else corePulse = 1; return false; });
      }
      const drawPackets = (wantFront) => {
        for (const pk of packets) {
          const nd = nodes[pk.i];
          for (let k = 5; k >= 0; k--) {
            const u = clamp(pk.u - k * 0.03); const ue = pk.out ? u : 1 - u;
            const q = P(bez(nd, ue)); if ((q[2] > 0) !== wantFront) continue;
            ctx.globalAlpha = (k ? (1 - k / 6) * 0.45 : 1) * (0.55 + 0.45 * ((q[2] + 1) / 2));
            ctx.fillStyle = pk.out ? col.ok : col.brand;
            ctx.beginPath(); ctx.arc(q[0], q[1], (k ? 2.2 : 3.4) * q[3], 0, Math.PI * 2); ctx.fill();
          }
        }
      };
      const fs = W < 420 ? 10.5 : 12;
      const drawNode = (i) => {
        const nd = nodes[i], q = np[i], depth = (q[2] + 1) / 2, r = Math.max(9, R * 0.075) * q[3];
        nd.pulse = Math.max(0, nd.pulse - dt * 1.8);
        if (nd.pulse > 0) { ctx.globalAlpha = nd.pulse * 0.7; ctx.strokeStyle = col.ok; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], r + (1 - nd.pulse) * 14, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 0.45 + 0.55 * depth;
        ctx.fillStyle = col.surface; ctx.beginPath(); ctx.arc(q[0], q[1], r + 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = nd.c; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = nd.fg || '#fff'; ctx.font = `800 ${Math.round(r * 1.05)}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(nd.l, q[0], q[1] + 0.5);
        ctx.globalAlpha = 0.3 + 0.7 * depth; ctx.fillStyle = col.text; ctx.font = `600 ${fs}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
        ctx.fillText(nd.n, q[0], q[1] + r + fs * 0.95);
      };
      const order = np.map((q, i) => [q[2], i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      drawPackets(false);
      order.filter((i) => np[i][2] <= 0).forEach(drawNode);

      // core
      const cr = R * 0.17;
      const glow = ctx.createRadialGradient(cx, cy, cr * 0.5, cx, cy, cr * (2.3 + corePulse * 0.6));
      glow.addColorStop(0, col.brand); glow.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.35 + corePulse * 0.25; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, cr * 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -time * 18;
      ctx.beginPath(); ctx.arc(cx, cy, cr * 1.4, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      const lg = ctx.createLinearGradient(cx - cr, cy - cr, cx + cr, cy + cr); lg.addColorStop(0, col.brand); lg.addColorStop(1, col.accent);
      ctx.globalAlpha = 1; ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(cx, cy, cr * (1 + corePulse * 0.06), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(cr * 1.05)}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('F', cx, cy + 1);

      drawPackets(true);
      order.filter((i) => np[i][2] > 0).forEach(drawNode);
      ctx.globalAlpha = 1;
    }

    const loop = Loop(draw);
    const sync = () => { if (!reduced && visible && !document.hidden) loop.start(); else { loop.stop(); if (reduced) { seedStatic(); draw(0); } } };
    cv.addEventListener('pointerdown', (e) => { if (reduced) return; dragging = true; lastX = e.clientX; lastT = performance.now(); cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(); pitchT = 0.32 + ((e.clientY - r.top) / r.height - 0.5) * 0.35;
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX, dts = Math.max(0.008, (now - lastT) / 1000);
      yaw += dx * 0.009; vel = clamp((dx * 0.009) / dts, -5, 5); lastX = e.clientX; lastT = now;
    });
    const end = () => { dragging = false; cv.classList.remove('drag'); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { pitchT = 0.32; });
    readColors(); resize();
    if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); if (!loop.on) { if (reduced) seedStatic(); draw(0); } }).observe(cv);
    const recolor = () => { readColors(); if (!loop.on) draw(0); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);
    new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    inView(cv, (v) => { visible = v; sync(); });
    visHooks.push(sync); motionHooks.push(sync);
    draw(0);
  }

  /* =====================================================================
     1. HERO: real dashboard in a framed window; tilts flat as you scroll, leans toward the pointer
     ===================================================================== */
  function heroScene() {
    const stage = $('#fwHero'); if (!stage) return;
    const win = $('.fw-window', stage);
    let tx = 0, ty = 0, cx = 0, cy = 0, visible = true, lastP = -1;
    // Runs only while something is moving: a scroll or pointer move kicks it, and it stops itself once the tilt has settled.
    // (It used to run every frame for as long as the hero was on screen, which Lighthouse counted as ~250 ms of blocking time on phones.)
    const apply = () => {
      const r = stage.getBoundingClientRect();
      const p = clamp(1 - (r.top - innerHeight * 0.15) / (innerHeight * 0.85)); // 0 when below the fold → 1 when near top
      const k = 0.12; cx += (tx - cx) * k; cy += (ty - cy) * k;
      win.style.setProperty('--rx', ((1 - p) * 14 - cy * 2).toFixed(2) + 'deg');
      win.style.setProperty('--ry', (cx * 3).toFixed(2) + 'deg');
      win.style.setProperty('--s', (0.94 + p * 0.06).toFixed(4));
      if (Math.abs(tx - cx) < 0.002 && Math.abs(ty - cy) < 0.002 && Math.abs(p - lastP) < 0.0005) loop.stop();
      lastP = p;
    };
    const loop = Loop(apply);
    const kick = () => { if (!reduced && visible && !document.hidden) loop.start(); };
    const sync = () => {
      if (reduced) { loop.stop(); win.style.setProperty('--rx', '0deg'); win.style.setProperty('--ry', '0deg'); win.style.setProperty('--s', '1'); return; }
      if (visible && !document.hidden) kick(); else loop.stop();
    };
    window.addEventListener('scroll', kick, { passive: true });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; kick(); }, { passive: true });
    }
    inView(stage, (v) => { visible = v; sync(); }, 0);
    visHooks.push(sync); motionHooks.push(sync);
    sync();
  }

  /* =====================================================================
     2. SCROLL REVEALS: [data-reveal] fades/rises in once
     ===================================================================== */
  function reveal() {
    const els = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
    document.documentElement.classList.add('fw-js');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
  }

  /* =====================================================================
     3. HOW-IT-WORKS GALLERY: the step in the middle of the viewport drives the sticky screen + "0N / 06"
     ===================================================================== */
  function gallery() {
    const root = $('#fwGallery'); if (!root) return;
    const steps = $$('.fw-step', root), shots = $$('.fw-stage-shot', root), dots = $$('.fw-dots i', root);
    const num = $('.fw-count b', root), cap = $('.fw-stage-cap', root);
    let cur = -1;
    const set = (i) => {
      if (i === cur) return; cur = i;
      steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
      shots.forEach((s, j) => { s.classList.toggle('is-active', j === i); if (j === i || j === i + 1) { const im = s.querySelector('img'); if (im) im.loading = 'eager'; } });
      dots.forEach((d, j) => d.classList.toggle('on', j <= i));
      if (num) num.textContent = String(i + 1).padStart(2, '0');
      if (cap) cap.textContent = steps[i].dataset.cap || '';
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      steps.forEach((s) => io.observe(s));
    }
    set(0);
  }

  const init = () => { header(); photos(); reveal(); heroScene(); gallery(); hub(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* ---------- Mega menu (desktop: hover/click panels; phone: burger + accordion) ---------- */
(() => {
  const menu = document.getElementById('fwMenu'); if (!menu) return;
  const btns = [...menu.querySelectorAll('.mm-btn')]; const burger = document.getElementById('mmBurger');
  const wide = () => window.matchMedia('(min-width: 961px)').matches;
  const close = (except) => btns.forEach((b) => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; } });
  const open = (b) => { close(b); b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).hidden = false; };
  let t; let hoverAt = 0, hoverBtn = null; // a mouse click on a desktop button comes right after the hover that opened it: keep it open
  btns.forEach((b) => {
    const item = b.parentElement;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (hoverBtn === b && Date.now() - hoverAt < 600) { open(b); return; } b.getAttribute('aria-expanded') === 'true' ? close() : open(b); });
    item.addEventListener('mouseenter', () => { if (!wide()) return; clearTimeout(t); if (b.getAttribute('aria-expanded') !== 'true') { hoverAt = Date.now(); hoverBtn = b; } open(b); });
    item.addEventListener('mouseleave', () => { if (!wide()) return; t = setTimeout(() => close(), 160); });
  });
  menu.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { close(); menu.classList.remove('mm-open'); burger && burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; } });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== burger) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const o = btns.find((b) => b.getAttribute('aria-expanded') === 'true'); close(); o && o.focus(); } });
  if (burger) burger.addEventListener('click', () => {
    const on = !menu.classList.contains('mm-open'); menu.classList.toggle('mm-open', on); burger.setAttribute('aria-expanded', String(on));
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); document.body.style.overflow = on ? 'hidden' : ''; if (!on) close();
  });
})();

// A link to a folded section (#compare) opens it, so the menu item lands on the table, not a closed summary.
(() => {
  const open = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; };
  window.addEventListener('hashchange', open); open();
})();
