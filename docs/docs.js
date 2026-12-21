// FraterCorp Help center: client-side search (search-index.json, no outside service) and "Was this helpful?" thumbs, which are
// kept only in this browser's localStorage (nothing is sent anywhere).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ---------- search ----------
  let index = null, loading = null;
  const load = () => loading || (loading = fetch('/docs/search-index.json').then((r) => r.json()).then((d) => (index = d.map((a) => ({ ...a, _t: norm(a.title), _s: norm(a.summary + ' ' + a.keywords + ' ' + a.headings), _b: norm(a.text) })))).catch(() => (index = [])));
  function score(a, words) {
    let s = 0;
    for (const w of words) {
      const re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (re.test(a._t)) s += 10; else if (a._t.includes(w)) s += 6;
      else if (re.test(a._s)) s += 4; else if (re.test(a._b)) s += 2; else if (w.length >= 4 && a._b.includes(w)) s += 1; else return 0; // every word must match somewhere
    }
    return s;
  }
  const find = (q) => { const words = norm(q).split(/\s+/).filter(Boolean); if (!words.length || !index) return []; return index.map((a) => ({ a, s: score(a, words) })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).slice(0, 8).map((x) => x.a); };

  const input = $('#dcQ'), box = $('#dcResults');
  if (input && box) {
    let items = [], active = -1;
    const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const mark = () => { [...box.querySelectorAll('a')].forEach((el, i) => { el.classList.toggle('on', i === active); el.setAttribute('aria-selected', String(i === active)); }); if (active >= 0) input.setAttribute('aria-activedescendant', 'dcr-' + active); };
    const draw = async () => {
      const q = input.value.trim(); if (!q) { close(); return; }
      await load(); items = find(q); active = items.length ? 0 : -1;
      box.innerHTML = items.length ? items.map((a, i) => `<a role="option" id="dcr-${i}" href="/docs/${esc(a.slug)}"><small>${esc(a.category)}</small><b>${esc(a.title)}</b><span>${esc(a.summary)}</span></a>`).join('')
        : `<div class="dc-none">No articles match “${esc(q)}”. Try a simpler word, like “FBA”, “labels” or “profit”.</div>`;
      box.hidden = false; input.setAttribute('aria-expanded', 'true'); mark();
    };
    input.addEventListener('input', draw);
    input.addEventListener('focus', () => { load(); if (input.value.trim()) draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); active = (active + 1) % items.length; mark(); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); active = (active - 1 + items.length) % items.length; mark(); }
      else if (e.key === 'Enter') { const a = items[active]; if (a) { e.preventDefault(); location.href = '/docs/' + a.slug; } else if (!input.value.trim()) e.preventDefault(); }
      else if (e.key === 'Escape') { close(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.dc-search')) close(); });
    const q = new URLSearchParams(location.search).get('q'); // /docs?q=… (the form works without JavaScript too)
    if (q) { input.value = q.slice(0, 80); input.focus(); draw(); }
    document.addEventListener('keydown', (e) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) { e.preventDefault(); input.focus(); } });
  }

  // ---------- topic list: always open beside the article on wide screens, folded under it on phones ----------
  const side = $('[data-side][data-fold]');
  if (side && window.matchMedia && matchMedia('(max-width: 900px)').matches) side.open = false;

  // ---------- was this helpful? (this browser only) ----------
  const slug = document.body.dataset.slug; const helpful = $('.dc-helpful');
  if (slug && helpful) {
    const KEY = 'fc_docs_helpful';
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
    const save = (v) => { try { const all = read(); if (v) all[slug] = v; else delete all[slug]; localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };
    const thanks = $('.dc-thanks', helpful);
    const show = (v, said) => {
      helpful.querySelectorAll('[data-vote]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vote === v)));
      if (said) thanks.textContent = v === 'up' ? 'Thanks! Glad it helped.' : v === 'down' ? 'Thanks for telling us. Try the related articles below, or ask the ✦ AI assistant inside FraterCorp.' : '';
    };
    show(read()[slug] || null, false);
    helpful.addEventListener('click', (e) => { const b = e.target.closest('[data-vote]'); if (!b) return; const v = b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.vote; save(v); show(v, true); });
  }
})();
