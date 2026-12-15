# fratercompany.com (generated, do not edit by hand)

This repo is the GitHub Pages copy of fratercompany.com. **It is generated**: the website's source lives in
[Gabev1017/fratercorp-app](https://github.com/Gabev1017/fratercorp-app), and this repo only holds the built output.

## Changing the website

Make the change in fratercorp-app, then publish it here:

| What | Source in fratercorp-app |
|---|---|
| Home page | `public/index.html`, `public/site.css`, `public/site.js` |
| Profit calculator | `public/profit-calculator.html`, `public/profit-calculator.js` |
| Privacy, Terms, Support | `scripts/build-legal.mjs` |
| Help center (`docs/`) | `docs-src/*.md`, built by `scripts/build-docs.mjs` |
| Blog (`blog/`: articles, `assets/`, `feed.xml`) | `public/blog/` |
| Images, video, fonts | `public/img`, `public/videos`, `public/fonts` |
| Build (CSS inlining, CSP, JSON-LD, sitemap, security.txt, 404) | `scripts/build-share.mjs` |

```bash
# in fratercorp-app, with this repo checked out next to it as ../fratercorp
scripts/publish-site.sh                                         # preview: trial buttons ask for early access
APP_URL=https://app.fratercompany.com scripts/publish-site.sh   # once the app is live
git -C ../fratercorp diff                                       # review, then commit and open a pull request here
```

The publish mirrors the build into this repo: **anything edited here by hand is overwritten by the next publish.**
CI catches it first: every page carries a build mark (`<meta name="generator" content="fratercorp-app build-share sha256-…">`),
and the Site quality workflow fails a page whose mark is missing or no longer matches.

## Files that are safe to edit here

`.github/` (quality checks), `lighthouserc.json`, `CNAME`, `.nojekyll`, `CLAUDE.md` and `README.md`. A publish keeps
these; everything else comes from the build.
