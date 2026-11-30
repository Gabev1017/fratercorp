// Website bot for fratercompany.com: checks every page and link, the SEO basics and the pages the App Store needs.
//   node .github/bots/site-health.mjs https://fratercompany.com   → checks the live site
//   node .github/bots/site-health.mjs .                           → serves this folder locally and checks it (pull requests)
// Writes a Markdown report to $GITHUB_STEP_SUMMARY (or stdout) and report.json. Exit code 1 when a blocking problem is found
// (a page or file that does not load, a broken internal link, a required page missing). SEO notes never fail the run.
// No dependencies: Node 20+ (fetch, http).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const target = process.argv[2] || 'https://fratercompany.com';
const REQUIRED = ['/', '/privacy.html', '/terms.html', '/support.html', '/profit-calculator.html']; // privacy + support URLs are required by App Store review
const MAX_PAGES = 60, SLOW_MS = 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

let base = target, server = null;
if (!/^https?:\/\//.test(target)) { // serve a folder the way GitHub Pages does (index.html, 404 for anything missing)
  const root = path.resolve(target);
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${server.address().port}/`;
}
const origin = new URL(base).origin;
const UA = { 'user-agent': 'FraterCorp website bot (GitHub Actions)' };

async function get(url, method = 'GET') {
  const t0 = Date.now();
  for (let i = 0; i < 3; i++) { // a flaky network is not a broken page: retry twice
    try {
      const r = await fetch(url, { method, redirect: 'follow', headers: UA, signal: AbortSignal.timeout(20000) });
      const body = method === 'GET' && /text\/html|xml|text\/plain/.test(r.headers.get('content-type') || '') ? await r.text() : (await r.body?.cancel?.(), '');
      if (r.status === 405 && method === 'HEAD') return get(url, 'GET');
      return { status: r.status, ms: Date.now() - t0, type: r.headers.get('content-type') || '', body, url: r.url };
    } catch (e) { if (i === 2) return { status: 0, ms: Date.now() - t0, error: e.cause?.code || e.name || e.message, body: '' }; await new Promise((s) => setTimeout(s, 1500 * (i + 1))); }
  }
}
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null; };

const blocking = [], notes = [], pages = {}, assets = new Set();
const note = (k, page, detail = '') => notes.push({ k, page, detail });
const block = (k, page, detail = '') => blocking.push({ k, page, detail });

const queue = REQUIRED.map((p) => new URL(p, base).href); const seen = new Set(queue);
while (queue.length && Object.keys(pages).length < MAX_PAGES) {
  const url = queue.shift(); const r = await get(url); const rel = url.replace(origin, '') || '/';
  pages[rel] = { status: r.status, ms: r.ms };
  if (r.status !== 200) { block(REQUIRED.includes(rel) ? 'Required page does not load' : 'Page does not load', rel, r.status ? `HTTP ${r.status}` : r.error); continue; }
  if (r.ms > SLOW_MS && server == null) note('Slow page', rel, `${r.ms} ms`);
  if (!/text\/html/.test(r.type)) continue;
  const html = r.body; const head = (html.match(/<head[\s\S]*?<\/head>/i) || [html])[0];
  const metas = head.match(/<meta\b[^>]*>/gi) || []; const meta = (k, v) => metas.find((m) => (attr(m, k) || '').toLowerCase() === v);
  const title = (head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || ''; const desc = attr(meta('name', 'description') || '', 'content') || '';
  if (!title) note('Missing <title>', rel); else if (title.length > 65) note('Title over 65 characters (cut off in Google)', rel, `${title.length}`);
  if (!desc) note('Missing meta description', rel); else if (desc.length > 165) note('Meta description over 165 characters (cut off in Google)', rel, `${desc.length}`);
  if (!meta('name', 'viewport')) block('No mobile viewport tag', rel);
  if (!/<html\b[^>]*\slang=/i.test(html)) note('No lang attribute', rel);
  if (!/rel=["']?canonical/i.test(head)) note('No canonical link', rel);
  if (!meta('property', 'og:image')) note('No link-preview image (og:image)', rel);
  const h1 = (html.match(/<h1\b/gi) || []).length; if (h1 !== 1) note(h1 ? 'More than one <h1>' : 'No <h1>', rel, `${h1}`);
  for (const t of html.match(/<img\b[^>]*>/gi) || []) if (attr(t, 'alt') == null) { note('Image without alt text', rel, attr(t, 'src') || ''); }
  if (origin.startsWith('https') && /\s(?:src|href)=["']http:\/\//i.test(html.replace(/<a\b[^>]*>/gi, ''))) block('Insecure http:// file on an https page', rel);
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (t) => t.match(/^<script\b[^>]*>/i)[0]); // links built inside inline scripts are not links
  for (const m of markup.matchAll(/\s(href|src|srcset|poster|content)=["']([^"']+)["']/gi)) {
    const vals = m[1].toLowerCase() === 'srcset' ? m[2].split(',').map((s) => s.trim().split(/\s+/)[0]) : [m[2]];
    for (const v of vals) {
      if (!v || v.includes('${') || /^(#|mailto:|tel:|javascript:|data:|sms:)/i.test(v) || (m[1].toLowerCase() === 'content' && !/^(https?:)?\/\/|^\//.test(v))) continue;
      let u; try { u = new URL(v, url); } catch { continue; } u.hash = '';
      if (u.origin !== origin && !(server == null && u.host === new URL(base).host)) { if (u.hostname === 'fratercompany.com' && server) u = new URL(u.pathname + u.search, base); else continue; }
      const isPage = /\.html?$|\/$/.test(u.pathname) || !path.extname(u.pathname);
      if (isPage && m[1].toLowerCase() === 'href') { if (!seen.has(u.href)) { seen.add(u.href); queue.push(u.href); } }
      else assets.add(JSON.stringify([u.href, rel]));
    }
  }
}
const checked = new Set();
for (const j of assets) { const [u, from] = JSON.parse(j); if (checked.has(u)) continue; checked.add(u); const r = await get(u, 'HEAD'); if (r.status !== 200) block('File does not load', u.replace(origin, ''), `${r.status ? 'HTTP ' + r.status : r.error} (linked from ${from})`); }
for (const [f, label] of [['/robots.txt', 'No robots.txt'], ['/sitemap.xml', 'No sitemap.xml']]) { const r = await get(new URL(f, base).href); if (r.status !== 200) note(label, f); }
if (server == null) { const r = await get(base.replace(/^https:/, 'http:')); if (r.status === 200 && !String(r.url).startsWith('https:')) block('http:// does not redirect to https://', '/', 'Turn on "Enforce HTTPS" in GitHub Pages settings'); }
server?.close();

const group = (list) => Object.entries(list.reduce((a, x) => ((a[x.k] ||= []).push(x), a), {}));
const md = [`## Website bot · ${server ? 'this pull request' : target}`, '', `${Object.keys(pages).length} pages and ${checked.size} files checked · ${blocking.length ? `**${blocking.length} problem${blocking.length === 1 ? '' : 's'} to fix**` : '**no blocking problems**'} · ${notes.length} SEO note${notes.length === 1 ? '' : 's'}`, ''];
if (blocking.length) { md.push('### Fix these', ''); for (const [k, xs] of group(blocking)) { md.push(`- **${k}** (${xs.length})`); for (const x of xs.slice(0, 10)) md.push(`  - \`${x.page}\`${x.detail ? ' · ' + x.detail : ''}`); } md.push(''); }
if (notes.length) { md.push('### SEO and polish', ''); for (const [k, xs] of group(notes)) md.push(`- ${k}: ${xs.slice(0, 6).map((x) => '`' + x.page + '`' + (x.detail ? ` (${x.detail})` : '')).join(', ')}${xs.length > 6 ? ` and ${xs.length - 6} more` : ''}`); md.push(''); }
md.push('| Page | Status | Time |', '|---|---|---|', ...Object.entries(pages).map(([p, x]) => `| \`${p}\` | ${x.status || 'error'} | ${x.ms} ms |`));
const out = md.join('\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out + '\n'); else console.log(out);
fs.writeFileSync('report.json', JSON.stringify({ target, blocking, notes, pages, report: out }, null, 2));
process.exit(blocking.length ? 1 : 0);
