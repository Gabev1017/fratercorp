/* FraterCorp blog: animated walkthrough clips + table-of-contents highlight. No dependencies.
   Clips autoplay only while on screen, pause in hidden tabs, and never autoplay with reduced motion. */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DUR = { click: 5200, sheet: 6200, chart: 5000 };

  function cellRef(a1) {
    const m = /^([A-Z]+)(\d+)$/.exec(String(a1 || '').toUpperCase());
    if (!m) return null;
    let c = 0; for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
    return { col: c - 1, row: +m[2] - 1, ref: m[0] };
  }
  const colName = (i) => { let s = ''; i++; while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };

  function scene(step) {
    if (step.kind === 'sheet') {
      const headers = step.headers || [];
      const rows = step.rows || [];
      const act = cellRef(step.active) || { col: headers.length - 1, row: 1, ref: colName(headers.length - 1) + '2' };
      const ncol = Math.max(headers.length, act.col + 1);
      let h = '<div class="sc-sheet"><div class="fx"><b>' + esc(act.ref) + '</b><i>fx</i><span data-type></span></div><div class="grid-wrap"><table class="grid"><thead><tr><th></th>';
      for (let c = 0; c < ncol; c++) h += '<th>' + colName(c) + '</th>';
      h += '</tr></thead><tbody><tr class="hdr"><th>1</th>';
      for (let c = 0; c < ncol; c++) h += '<td' + (act.row === 0 && act.col === c ? ' class="act"' : '') + '>' + esc(headers[c] ?? '') + '</td>';
      h += '</tr>';
      const nrow = Math.max(rows.length, act.row);
      for (let r = 0; r < nrow; r++) {
        h += '<tr><th>' + (r + 2) + '</th>';
        for (let c = 0; c < ncol; c++) {
          const isAct = act.row === r + 1 && act.col === c;
          const v = rows[r] ? rows[r][c] : '';
          h += '<td' + (isAct ? ' class="act" data-act' : '') + '>' + (isAct ? '' : esc(v ?? '')) + '</td>';
        }
        h += '</tr>';
      }
      return h + '</tbody></table></div></div>';
    }
    if (step.kind === 'chart') {
      const vals = (step.values || []).map(Number);
      const max = Math.max(...vals, 1);
      const unit = step.unit || '';
      const fmt = (v) => unit === '$' ? '$' + v.toLocaleString('en-US') : unit === '%' ? v + '%' : v.toLocaleString('en-US') + (unit && unit !== 'units' ? ' ' + unit : '');
      return '<div class="sc-chart" role="img" aria-label="' + esc((step.labels || []).map((l, i) => l + ' ' + fmt(vals[i])).join(', ')) + '">' +
        vals.map((v, i) => '<div class="b" data-h="' + Math.max(4, Math.round(v / max * 100)) + '"><span>' + esc(fmt(v)) + '</span><em>' + esc((step.labels || [])[i] ?? '') + '</em></div>').join('') + '</div>';
    }
    const path = step.path || [];
    return '<div class="sc-click"><div class="sc-path">' + path.map((p, i) => (i ? '<em aria-hidden="true">›</em>' : '') + '<span>' + esc(p) + '</span>').join('') +
      '</div><div class="sc-panel"><div class="ln"></div><div class="ln"></div><div class="ln"></div></div>' +
      (step.button ? '<div class="sc-btn">' + esc(step.button) + '</div>' : '') + '</div>';
  }

  function initClip(root) {
    let data;
    try { data = JSON.parse(root.querySelector('script.clip-data').textContent); } catch { return; }
    const steps = (data.steps || []).filter(Boolean);
    if (!steps.length) return;
    root.classList.add('js');
    const stage = root.querySelector('.clip-stage');
    stage.innerHTML = '<div class="win"><div class="win-top"><i></i><i></i><i></i><b data-app></b></div><div class="win-body" data-body aria-hidden="true"><div class="cursor" data-cursor></div><div data-scene></div></div>' +
      '<div class="dots" data-dots>' + steps.map((s, i) => '<button type="button" aria-label="Step ' + (i + 1) + ': ' + esc(s.caption) + '"></button>').join('') + '</div>' +
      '<div class="win-cap" aria-live="polite"><span class="n" data-n></span><p data-cap></p></div></div>';
    const $ = (s) => stage.querySelector(s);
    const body = $('[data-body]'), sc = $('[data-scene]'), cur = $('[data-cursor]'), dots = [...$('[data-dots]').children], cap = $('.win-cap');
    const playBtn = root.querySelector('[data-play]');
    // Phones (as blog.css): the step bars are too narrow for a 44 px target, so they show progress only; Previous / Next step do the stepping
    const PHONE = matchMedia('(max-width: 760px)'), dotsBox = $('[data-dots]');
    const phoneDots = () => { if (PHONE.matches) dotsBox.setAttribute('aria-hidden', 'true'); else dotsBox.removeAttribute('aria-hidden'); dots.forEach((d) => { d.tabIndex = PHONE.matches ? -1 : 0; }); };
    PHONE.addEventListener?.('change', phoneDots); phoneDots();
    let i = 0, timer = 0, subs = [], playing = !RM.matches, visible = false;
    const later = (fn, ms) => { const s = { fn, done: false }; s.t = setTimeout(() => { s.done = true; fn(); }, RM.matches ? 0 : ms); subs.push(s); };
    const clearSubs = () => { subs.forEach((s) => clearTimeout(s.t)); subs = []; };
    // Pause (WCAG 2.2.2): the step on screen jumps to its end state at once, so nothing keeps moving after the press
    const finish = () => { while (subs.length) { const run = subs; subs = []; run.forEach((s) => { clearTimeout(s.t); if (!s.done) { s.done = true; s.fn(); } }); } };
    const moveCursor = (el, tap) => {
      if (!el) return;
      const b = body.getBoundingClientRect(), r = el.getBoundingClientRect();
      cur.style.transform = 'translate(' + Math.round(r.left - b.left + r.width * .6) + 'px,' + Math.round(r.top - b.top + r.height * .55) + 'px)';
      if (tap) later(() => { cur.classList.remove('tap'); void cur.offsetWidth; cur.classList.add('tap'); }, 700);
    };
    function show(n) {
      clearSubs(); clearTimeout(timer);
      i = (n + steps.length) % steps.length;
      const s = steps[i];
      $('[data-app]').textContent = s.app || data.app || '';
      $('[data-n]').textContent = (i + 1) + '/' + steps.length;
      $('[data-cap]').textContent = s.caption || '';
      sc.innerHTML = scene(s);
      dots.forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'on' : ''; d.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      const dur = DUR[s.kind] || 5000;
      root.style.setProperty('--dur', dur + 'ms');
      cur.style.display = 'block';
      if (s.kind === 'click') {
        const parts = [...sc.querySelectorAll('.sc-path span')], btn = sc.querySelector('.sc-btn');
        cur.style.transform = 'translate(20px, 240px)';
        parts.forEach((p, k) => later(() => { p.classList.add('lit'); moveCursor(p, true); }, 350 + k * 850));
        if (btn) later(() => { moveCursor(btn, true); later(() => btn.classList.add('press'), 700); }, 350 + parts.length * 850);
      } else if (s.kind === 'sheet') {
        const out = sc.querySelector('[data-type]'), cell = sc.querySelector('[data-act]');
        const f = String(s.formula || '');
        if (cell) { cur.style.transform = 'translate(20px, 240px)'; later(() => moveCursor(cell, true), 200); }
        const step = Math.max(28, Math.min(70, 2600 / Math.max(f.length, 1)));
        if (RM.matches) { out.textContent = f; if (cell) cell.textContent = s.result ?? ''; }
        else {
          for (let k = 1; k <= f.length; k++) later(() => { out.textContent = f.slice(0, k); if (cell) cell.textContent = f.slice(0, k); }, 900 + k * step);
          later(() => { if (cell) { cell.textContent = s.result ?? ''; cell.classList.add('pop'); } }, 900 + f.length * step + 450);
        }
      } else if (s.kind === 'chart') {
        cur.style.display = 'none';
        const bars = [...sc.querySelectorAll('.b')];
        bars.forEach((b, k) => later(() => { b.style.height = b.dataset.h + '%'; }, 200 + k * 160));
      }
      if (playing && visible && !document.hidden) timer = setTimeout(() => show(i + 1), dur);
    }
    function setPlaying(p) {
      playing = p; root.classList.toggle('paused', !p);
      // the label says what a press does, so no aria-pressed on top (a toggle's name must not change), as the home page's Pause
      if (playBtn) playBtn.textContent = p ? 'Pause' : 'Play';
      // the caption is announced only when the reader moves the steps, not every few seconds while it plays (ARIA carousel pattern)
      cap.setAttribute('aria-live', p ? 'off' : 'polite');
      clearTimeout(timer);
      if (p && visible && !document.hidden) show(i); else if (!p) finish();
    }
    playBtn?.removeAttribute('aria-pressed');
    dots.forEach((d, k) => d.addEventListener('click', () => { setPlaying(false); show(k); }));
    root.querySelector('[data-prev]')?.addEventListener('click', () => { setPlaying(false); show(i - 1); });
    root.querySelector('[data-next]')?.addEventListener('click', () => { setPlaying(false); show(i + 1); });
    playBtn?.addEventListener('click', () => setPlaying(!playing));
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      clearTimeout(timer);
      if (visible && playing) show(i);
    }, { threshold: .35 }).observe(root);
    document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden && visible && playing) timer = setTimeout(() => show(i + 1), 2500); });
    show(0);
    setPlaying(playing);
  }
  document.querySelectorAll('.clip').forEach(initClip);

  // table of contents: highlight the section in view
  const links = [...document.querySelectorAll('.toc-side a[href^="#"]')];
  if (links.length && 'IntersectionObserver' in window) {
    const map = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { links.forEach((a) => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  // blog index filters
  const fb = [...document.querySelectorAll('.filters button')];
  fb.forEach((b) => b.addEventListener('click', () => {
    fb.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const cat = b.dataset.cat;
    document.querySelectorAll('[data-cat-item]').forEach((c) => { c.hidden = cat !== 'All' && c.dataset.catItem !== cat; });
  }));
  const pick = () => { const b = fb.find((x) => x.dataset.cat.toLowerCase() === decodeURIComponent(location.hash.slice(1)).toLowerCase()); if (b) b.click(); };
  if (fb.length) { pick(); addEventListener('hashchange', pick); }
})();

/* phone menu: close on Escape, outside tap, or link tap */
(function () {
  var m = document.querySelector('.mnav');
  if (!m) return;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
  document.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
  m.addEventListener('toggle', function () { m.querySelector('summary').setAttribute('aria-label', m.open ? 'Close menu' : 'Open menu'); });
})();
// Marketplaces dropdown (2026-12-20): close on Escape and on a click outside
(function () {
  var d = document.querySelector('.mk');
  if (!d) return;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); } });
  document.addEventListener('click', function (e) { if (d.open && !d.contains(e.target)) d.open = false; });
})();
