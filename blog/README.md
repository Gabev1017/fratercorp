# FraterCorp blog

Static blog for fratercompany.com/blog/. Posts are Markdown; the build turns them into plain HTML that GitHub Pages serves as-is.

## Add or edit a post

1. Write `blog/posts/<slug>.md` with the front matter used by the existing posts (title, description, slug, date, type, topics, keyword, hero, hero_alt, related).
2. Run `pip install markdown pillow` once, then `python3 blog/_src/build.py` from the repo root.
3. Commit the `.md` file and the generated `blog/` output together.

The build copies the site's shared styles from `support.html`, so if the site look changes (for example the vivid glass in PR #4), rebuild the blog to match.

## What each page gets

- Title, description, canonical URL, Open Graph and Twitter tags, a 1200×630 share image (`blog/og/`)
- `BlogPosting` and `BreadcrumbList` JSON-LD; the index has `Blog` JSON-LD
- Table of contents, key takeaways, FAQ, screenshots, references, trial CTA and related posts
- `blog/sitemap.xml` and `blog/feed.xml` (RSS)

## Keyword map

| Post | Main search phrase | Type |
|---|---|---|
| how-to-use-ai-in-ecommerce | how to use AI in ecommerce | Guide (pillar) |
| shopify-ai-tools-sidekick | Shopify AI tools / Shopify Sidekick | Guide |
| amazon-seller-central-ai-tools | Amazon Seller Central AI / Seller Assistant | Guide |
| walmart-marketplace-integration-guide | Walmart Marketplace integration / API key | Guide |
| ecommerce-sales-report-excel | ecommerce sales report Excel / Power Query refresh | Guide |
| multichannel-inventory-management | multichannel inventory management | Guide |
| reorder-point-formula | reorder point formula | Quick tip |
| can-you-offer-a-coupon-for-a-review | coupon for a review Amazon / FTC review rule | Quick tip |
| ai-product-description-prompts | AI prompts for product descriptions | Quick tip |
| holiday-shipping-deadlines-2026 | holiday shipping deadlines 2026 (refresh dates each Sept) | Quick tip |
| acos-vs-tacos | acos vs tacos | Quick tip |
| quickbooks-online-amazon-shopify | quickbooks online amazon integration | Guide |

## Rules for new posts

- Product claims only from `marketing/content-kit.md` (no "real-time", "never oversell", accuracy %, fake stats or testimonials).
- Cite official sources (marketplace help centres, developer docs, FTC, Microsoft) and link them in a References section.
- Screenshots carry "Demo workspace · sample data" in the caption.
- Every post links to at least two other posts and ends with the trial CTA.

## After merge

Submit `https://fratercompany.com/blog/sitemap.xml` in Google Search Console, and add it to `robots.txt` (`Sitemap:` line) once the root sitemap from PR #5 lands.
