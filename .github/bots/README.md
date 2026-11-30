# fratercompany.com bots

| Bot | When | What it does |
|---|---|---|
| Website bot (`workflows/website-bot.yml`) | Every 6 hours, every push to `main`, every pull request | Loads every page and file, follows every internal link, checks the SEO basics (title, description, canonical, h1, alt text, og:image, robots.txt, sitemap.xml) and the pages App Store review needs (privacy, terms, support). On a pull request it checks the files before they go live and fails on a broken page, link or file. On the schedule it checks the live site and keeps **one** issue labelled `website-bot` open while something is broken, then closes it when the site is fixed. |
| Speed bot (`workflows/lighthouse.yml`) | Mondays 07:23 UTC, or Run workflow | Lighthouse on all 5 pages (3 runs each). Fails when accessibility or SEO is under 95, warns when performance is under 90. Reports are attached to the run. |

Run the website bot yourself: `node .github/bots/site-health.mjs .` (this folder) or `node .github/bots/site-health.mjs https://fratercompany.com`.

The site files are built from Gabev1017/fratercorp-app (`SHARE_HOME=index.html node scripts/build-share.mjs`); that build also writes `robots.txt`, `sitemap.xml` and the canonical links. The app has a matching in-app bot, **Website watch**, under AI agents → Website.
