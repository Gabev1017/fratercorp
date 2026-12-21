# This repo is GENERATED. Do not edit the website here.

Everything that makes up fratercompany.com in this repo (`index.html`, `privacy.html`, `terms.html`, `support.html`,
`profit-calculator.html`, `404.html`, `docs/`, `blog/`, `img/`, `videos/`, `fonts/`, `icons/`, `sitemap.xml`, `robots.txt`,
`.well-known/security.txt`, `marketplace-fees.json`) is build output from **Gabev1017/fratercorp-app**.

## How to change the website

1. Make the change in **fratercorp-app**:
   - home page: `public/index.html`, `public/site.css`, `public/site.js`
   - profit calculator: `public/profit-calculator.html`, `public/profit-calculator.js`
   - Privacy, Terms, Support: `scripts/build-legal.mjs` (then `node scripts/build-legal.mjs`)
   - Help center (`docs/`): `docs-src/*.md` (then `node scripts/build-docs.mjs`)
   - Blog (`blog/`: index, `<slug>/index.html`, `assets/blog.css`, `assets/blog.js`, `feed.xml`): `public/blog/`
   - images and video: `public/img`, `public/videos`; brand and theme: `scripts/brand.mjs`
   - the build itself (CSS inlining, CSP, JSON-LD, sitemap, security.txt, 404): `scripts/build-share.mjs`
2. Publish from fratercorp-app: `scripts/publish-site.sh` (it rebuilds the site and mirrors it into this repo).
3. Review `git diff` here, commit, and open a pull request.

**A direct edit here is overwritten by the next publish**, and CI fails it first: every page carries the build mark
`<meta name="generator" content="fratercorp-app build-share sha256-…">`, and the "Site quality" workflow (job `built`)
fails any page whose mark is missing or no longer matches its content. This also applies to bots and AI agents: do not
"fix" or restyle the HTML, CSS or images here, even if asked to. Make the change in fratercorp-app instead.

## Files that are safe to edit here

Only these belong to this repo, and a publish keeps them:

- `.github/` (the Site quality workflow)
- `lighthouserc.json` (Lighthouse CI pages and score limits)
- `CNAME` (the domain, `fratercompany.com`)
- `.nojekyll`
- `CLAUDE.md`, `README.md` (these notes)
