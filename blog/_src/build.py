#!/usr/bin/env python3
"""Build the FraterCorp blog: blog/posts/*.md -> blog/<slug>/index.html, blog/index.html,
blog/sitemap.xml and blog/feed.xml.

Run from the repo root:  python3 blog/_src/build.py
Needs: pip install markdown pillow   (pillow only for the share images)

Each post starts with a front-matter block between --- lines:
  title, description, slug, date (YYYY-MM-DD), updated, type (Guide | Quick tip),
  topics (comma list), keyword (main search phrase), hero, hero_alt, related (comma slugs)
The site's shared styles are copied from support.html at build time, so the blog
always matches the live look (and picks up any later site restyle on the next build).
"""
import datetime as dt, html, json, math, os, re, sys
from pathlib import Path
import markdown

ROOT = Path(__file__).resolve().parents[2]
BLOG = ROOT / "blog"
SITE = "https://fratercompany.com"
AUTHOR = "FraterCorp Editorial Team"
TRIAL = "/#early"

def esc(s): return html.escape(s, quote=True)

# ---------- shared site shell (styles, favicon, liquid-glass script) ----------
sup = (ROOT / "support.html").read_text()
if 'href="site-glass.css"' in sup:          # v4+: shared stylesheet file
    SITE_CSS = '<link rel="stylesheet" href="/site-glass.css">'
else:                                        # older builds inlined the shared styles
    i = sup.index("<style>:root { color-scheme: dark; }")
    SITE_CSS = sup[i:sup.index("</style>", i) + 8]
BUBBLES = '<div class="v4-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' if "v4-bubbles" in sup else ""
ICONS = "\n".join(re.findall(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>', sup)).replace('href="icons/', 'href="/icons/')
k = sup.index("<script>/* ---------- Real liquid glass")
GLASS_JS = sup[k:sup.index("</script>", k) + 9]
LOGO_SVG = re.search(r'<svg class="logo-icon".*?</svg>', sup, re.S).group(0)
THEME = re.search(r'<meta name="theme-color"[^>]*>', sup).group(0)

BLOG_CSS = (BLOG / "_src" / "blog.css").read_text()

def header(active="blog"):
    return f'''<a class="fw-skip" href="#main">Skip to content</a>
<header class="bl-top fc-bar"><a class="logo" href="/">{LOGO_SVG}FraterCorp</a>
  <nav aria-label="Main"><span class="fc-seg bl-links"><a href="/#features">Features</a><a href="/#pricing">Pricing</a><a href="/blog/"{' aria-current="page"' if active=="blog" else ''}>Blog</a></span><a class="btn primary fc-primary" href="{TRIAL}">Start free trial</a></nav></header>'''

FOOTER = f'''<footer class="bl-foot"><div><a class="logo" href="/">{LOGO_SVG}FraterCorp</a><p>Every marketplace. One back office.</p></div>
  <nav aria-label="Footer"><a href="/">Home</a><a href="/blog/">Blog</a><a href="/profit-calculator.html">Profit calculator</a><a href="/#pricing">Pricing</a><a href="/support.html">Support</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/blog/feed.xml">RSS</a></nav>
  <p class="bl-copy">© 2026 FraterCorp · Encrypted credentials · Isolated workspaces</p></footer>'''

def page(title, desc, canonical, body, og_image, og_alt, og_type="website", jsonld=(), extra_head=""):
    ld = "\n".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in jsonld)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="alternate" type="application/rss+xml" title="FraterCorp Blog" href="{SITE}/blog/feed.xml">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="FraterCorp">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(og_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{og_image}">
{extra_head}{THEME}
{ICONS}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
{SITE_CSS}
<style>{BLOG_CSS}</style>
{ld}
</head>
<body class="mkt">
{BUBBLES}
<div class="bl">
{header()}
<main id="main">
{body}
</main>
{FOOTER}
</div>
{GLASS_JS}
</body>
</html>
'''

# ---------- posts ----------
def parse(path):
    raw = path.read_text()
    m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            key, val = line.split(":", 1); meta[key.strip()] = val.strip()
    meta["body_md"] = m.group(2)
    meta["topics"] = [t.strip() for t in meta.get("topics", "").split(",") if t.strip()]
    meta["related"] = [t.strip() for t in meta.get("related", "").split(",") if t.strip()]
    meta.setdefault("updated", meta["date"])
    words = len(re.findall(r"\w+", re.sub(r"<[^>]+>", " ", meta["body_md"])))
    meta["words"] = words
    meta["minutes"] = max(1, math.ceil(words / 230))
    return meta

def nice_date(d): return dt.date.fromisoformat(d).strftime("%B %-d, %Y")

def render_md(md_text):
    md = markdown.Markdown(extensions=["toc", "tables", "fenced_code", "attr_list", "md_in_html", "footnotes"],
                           extension_configs={"toc": {"toc_depth": "2-2", "permalink": False}})
    out = md.convert(md_text)
    # external links open safely in a new tab
    out = re.sub(r'<a href="(https?://(?!fratercompany\.com)[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', out)
    # "- [ ] item" checklists
    out = out.replace("<li>[ ] ", '<li class="bl-check">')
    out = re.sub(r"<ul>\n(?=<li class=\"bl-check\">)", '<ul class="bl-checklist">\n', out)
    # tables scroll on phones
    out = out.replace("<table>", '<div class="bl-table"><table>').replace("</table>", "</table></div>")
    return out, md.toc_tokens

def og_image_for(p):
    try:
        from PIL import Image, ImageDraw, ImageFont, ImageFilter
    except ImportError:
        return f"{SITE}/img/brand/og-1200x630.png"
    out = BLOG / "og" / f"{p['slug']}.png"
    out.parent.mkdir(exist_ok=True)
    W, H = 1200, 630
    img = Image.new("RGB", (W, H))
    px = img.load()
    stops = [(0, (11, 16, 36)), (.55, (27, 22, 64)), (1, (58, 42, 107))]
    for x in range(W):
        for y in range(0, H, 1):
            t = (x / W) * .75 + (y / H) * .25
            for a, b in zip(stops, stops[1:]):
                if a[0] <= t <= b[0]:
                    u = (t - a[0]) / (b[0] - a[0]); c = tuple(int(a[1][j] + (b[1][j] - a[1][j]) * u) for j in range(3)); break
            px[x, y] = c
    d = ImageDraw.Draw(img, "RGBA")
    d.rounded_rectangle((60, 60, W - 60, H - 60), 36, fill=(255, 255, 255, 16), outline=(255, 255, 255, 60), width=2)
    fdir = "/usr/share/fonts/opentype/inter/"
    big = ImageFont.truetype(fdir + "InterDisplay-ExtraBold.otf", 62)
    small = ImageFont.truetype(fdir + "Inter-SemiBold.otf", 28)
    tag = ImageFont.truetype(fdir + "Inter-Bold.otf", 24)
    label = p["type"].upper() + "  ·  " + " · ".join(p["topics"][:2]).upper()
    d.text((110, 110), label, font=tag, fill=(184, 194, 232))
    words, lines, cur = p["title"].split(), [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if d.textlength(test, font=big) > W - 220: lines.append(cur); cur = w
        else: cur = test
    lines.append(cur)
    y = 165
    for ln in lines[:4]:
        d.text((108, y), ln, font=big, fill=(255, 255, 255)); y += 74
    d.text((110, H - 130), "FraterCorp Blog  ·  Every marketplace. One back office.", font=small, fill=(200, 205, 235))
    img.save(out, optimize=True)
    return f"{SITE}/blog/og/{p['slug']}.png"

def card(p, size=""):
    return f'''<article class="bl-card fc-panel {size}" data-topics="{esc(' '.join(t.lower() for t in p['topics']))} {'tip' if p['type']=='Quick tip' else 'guide'}">
  <a href="/blog/{p['slug']}/" class="bl-card-link">
    <div class="bl-card-img"><img src="{p['hero']}" alt="" loading="lazy" decoding="async" width="1440" height="900"></div>
    <div class="bl-card-body"><p class="bl-kicker"><span class="bl-type {'tip' if p['type']=='Quick tip' else ''}">{p['type']}</span> {p['minutes']} min read</p>
    <h3>{esc(p['title'])}</h3><p>{esc(p['description'])}</p></div></a></article>'''

def build():
    posts = sorted((parse(f) for f in (BLOG / "posts").glob("*.md")), key=lambda p: (p["date"], -int(p.get("order", 50))), reverse=True)
    by = {p["slug"]: p for p in posts}
    for p in posts:
        body_html, toc = render_md(p["body_md"])
        url = f"{SITE}/blog/{p['slug']}/"
        og = og_image_for(p)
        toc_html = "".join(f'<li><a href="#{t["id"]}">{esc(html.unescape(t["name"]))}</a></li>' for t in toc
                           if t["name"] not in ("References", "Key takeaways", "The short version", "The short answer"))
        rel = [by[s] for s in p["related"] if s in by][:3] or [q for q in posts if q is not p][:3]
        jsonld = [
            {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p["title"], "description": p["description"],
             "image": [og, SITE + p["hero"]], "datePublished": p["date"], "dateModified": p["updated"],
             "author": {"@type": "Organization", "name": AUTHOR, "url": SITE + "/blog/"},
             "publisher": {"@type": "Organization", "name": "FraterCorp", "url": SITE, "logo": {"@type": "ImageObject", "url": SITE + "/icons/apple-touch-icon.png"}},
             "mainEntityOfPage": url, "keywords": ", ".join([p.get("keyword", "")] + p["topics"]), "wordCount": p["words"],
             "articleSection": p["type"], "inLanguage": "en-US"},
            {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "/blog/"},
                {"@type": "ListItem", "position": 3, "name": p["title"], "item": url}]},
        ]
        upd = f' · Updated <time datetime="{p["updated"]}">{nice_date(p["updated"])}</time>' if p["updated"] != p["date"] else ""
        body = f'''<article class="bl-post">
<nav class="bl-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/blog/">Blog</a><span aria-hidden="true">/</span><span>{esc(p['topics'][0] if p['topics'] else p['type'])}</span></nav>
<header class="bl-head">
  <p class="bl-kicker"><span class="bl-type {'tip' if p['type']=='Quick tip' else ''}">{p['type']}</span>{''.join(f'<a class="bl-topic" href="/blog/#{t.lower()}">{esc(t)}</a>' for t in p['topics'])}</p>
  <h1>{esc(p['title'])}</h1>
  <p class="bl-dek">{esc(p['description'])}</p>
  <p class="bl-byline">By {AUTHOR} · <time datetime="{p['date']}">{nice_date(p['date'])}</time>{upd} · {p['minutes']} min read</p>
</header>
<figure class="bl-hero fc-panel"><img src="{p['hero']}" alt="{esc(p['hero_alt'])}" width="1440" height="900" fetchpriority="high" decoding="async"></figure>
<div class="bl-layout">
  <aside class="bl-toc fc-panel" aria-label="On this page"><p>On this page</p><ol>{toc_html}</ol></aside>
  <div class="bl-body">
{body_html}
  <aside class="bl-cta fc-panel" aria-label="Try FraterCorp">
    <h2>Run every marketplace from one back office</h2>
    <p>FraterCorp connects Amazon, Shopify, eBay, Walmart, WooCommerce, Etsy, TikTok Shop and Mercado Libre. Orders sync every 15 minutes by default, your Excel workbook fills itself, and the AI assistant only acts after you confirm.</p>
    <p class="bl-cta-btns"><a class="btn primary" href="{TRIAL}">Start your 14-day free trial</a><a class="btn fw-btn-glass" href="/profit-calculator.html">Try the free profit calculator</a></p>
    <p class="bl-cta-note">No credit card needed. Plans from $29/month.</p>
  </aside>
  </div>
</div>
<section class="bl-related" aria-labelledby="rel-h"><h2 id="rel-h">Keep reading</h2><div class="bl-grid">{''.join(card(r) for r in rel)}</div></section>
</article>'''
        out = BLOG / p["slug"] / "index.html"
        out.parent.mkdir(exist_ok=True)
        out.write_text(page(f"{p['title']} | FraterCorp Blog", p["description"], url, body, og, p["title"], "article", jsonld,
                            f'<meta property="article:published_time" content="{p["date"]}">\n<meta property="article:modified_time" content="{p["updated"]}">\n'))
        print("built", out.relative_to(ROOT), p["words"], "words")

    # ---------- index ----------
    topics = ["AI", "Shopify", "Amazon", "Walmart", "Excel", "Inventory", "Reviews"]
    chips = '<button type="button" class="bl-chip" aria-pressed="true" data-f="all">All</button>' + \
            '<button type="button" class="bl-chip" aria-pressed="false" data-f="guide">Guides</button>' + \
            '<button type="button" class="bl-chip" aria-pressed="false" data-f="tip">Quick tips</button>' + \
            "".join(f'<button type="button" class="bl-chip" aria-pressed="false" data-f="{t.lower()}">{t}</button>' for t in topics)
    lead, rest = posts[0], posts[1:]
    body = f'''<header class="bl-index-head">
  <p class="fc-eyebrow">The FraterCorp Blog</p>
  <h1 class="fc-h1">AI and automation guides<br><span>for multichannel sellers.</span></h1>
  <p class="bl-dek fc-lede">Practical guides and quick tips on using AI with Shopify, Amazon Seller Central, Walmart Marketplace and Excel. Written by operators, with sources you can check.</p>
</header>
<section aria-label="Featured article" class="bl-feature">{card(lead, "bl-card-lg")}</section>
<section aria-labelledby="all-h"><div class="bl-filter-row"><h2 id="all-h">All articles</h2><div class="bl-chips" role="group" aria-label="Filter articles">{chips}</div></div>
<div class="bl-grid" id="blGrid">{''.join(card(p) for p in rest)}</div>
<p class="bl-empty" id="blEmpty" hidden>No articles on that topic yet.</p></section>
<script>(()=>{{const g=document.getElementById('blGrid'),e=document.getElementById('blEmpty'),cs=[...document.querySelectorAll('.bl-chip')];
const all=[...document.querySelectorAll('.bl-card[data-topics]')];
const set=f=>{{cs.forEach(c=>c.setAttribute('aria-pressed',c.dataset.f===f));let n=0;all.forEach(a=>{{const on=f==='all'||a.dataset.topics.split(' ').includes(f);a.hidden=!on;if(on&&a.closest('#blGrid'))n++;}});e.hidden=n>0;}};
cs.forEach(c=>c.addEventListener('click',()=>{{set(c.dataset.f);history.replaceState(null,'',c.dataset.f==='all'?location.pathname:'#'+c.dataset.f);}}));
const h=location.hash.slice(1);if(h&&cs.some(c=>c.dataset.f===h))set(h);}})();</script>'''
    jsonld = [{"@context": "https://schema.org", "@type": "Blog", "name": "FraterCorp Blog", "url": SITE + "/blog/",
               "description": "Guides and quick tips on AI, Shopify, Amazon, Walmart and Excel for multichannel sellers.",
               "publisher": {"@type": "Organization", "name": "FraterCorp", "url": SITE},
               "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": f"{SITE}/blog/{p['slug']}/", "datePublished": p["date"]} for p in posts]}]
    (BLOG / "index.html").write_text(page("Blog: AI, Shopify, Amazon, Walmart and Excel guides for sellers | FraterCorp",
        "Practical guides and quick tips on using AI with Shopify, Amazon Seller Central, Walmart Marketplace and Excel, for multichannel ecommerce sellers.",
        SITE + "/blog/", body, f"{SITE}/img/brand/og-1200x630.png", "FraterCorp Blog", "website", jsonld))
    print("built blog/index.html")

    # ---------- sitemap + feed ----------
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          f"  <url><loc>{SITE}/blog/</loc><lastmod>{max(p['updated'] for p in posts)}</lastmod></url>"]
    sm += [f"  <url><loc>{SITE}/blog/{p['slug']}/</loc><lastmod>{p['updated']}</lastmod></url>" for p in posts]
    sm.append("</urlset>")
    (BLOG / "sitemap.xml").write_text("\n".join(sm) + "\n")
    def rfc(d): return dt.datetime.combine(dt.date.fromisoformat(d), dt.time(12)).strftime("%a, %d %b %Y %H:%M:%S +0000")
    items = "".join(f'''
    <item><title>{esc(p['title'])}</title><link>{SITE}/blog/{p['slug']}/</link><guid>{SITE}/blog/{p['slug']}/</guid><pubDate>{rfc(p['date'])}</pubDate><description>{esc(p['description'])}</description></item>''' for p in posts)
    (BLOG / "feed.xml").write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>FraterCorp Blog</title><link>{SITE}/blog/</link><description>AI and automation guides for multichannel sellers.</description><language>en-us</language>{items}
</channel></rss>
''')
    print("built sitemap.xml, feed.xml")

if __name__ == "__main__":
    build()
