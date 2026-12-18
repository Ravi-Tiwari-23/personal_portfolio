# RAVI.EXE V5 implementation and release handoff

## Portfolio changes

- The public site uses cobalt, lavender, orange, and ink on a light canvas, with a matching navy theme. The homepage leads with the new copy and a fixed size stack of CMS featured projects. Project media comes from existing records. Covers drawn for projects without media are labeled as illustrations.
- The carousel advances every five seconds when visible and idle. It supports arrows, direct slide selection, keyboard arrows, and touch swipes. Hover, focus, offscreen state, tab visibility, the motion preference, and the pause control affect autoplay. The project grid remains available with JavaScript disabled.
- The homepage adds circuit animations, six service illustrations, CMS skills, an illustrated About section, a connected delivery timeline, FAQs and a project CTA. The developer playground moved to the About page. Public pages share the same header, footer, colors and typography.
- Enabled website inquiries use three progressively enhanced steps. Flask still validates submissions, checks CSRF, rate limits posts, suppresses duplicates and confirms success after commit. Service cards preselect the service on the server. With the commercial flag disabled, the public CTAs route into the existing general form with helpful prefills.
- In the authenticated inbox, service and status filters work together. A separate CSRF protected POST saves the status and up to 5,000 characters of private notes. Read state and project status are separate.

## Local review

Run the isolated review server with `python tests/portfolio_v5_preview.py` and open [the V5 preview](http://127.0.0.1:5025/). This server uses disposable in-memory SQLite, checked-in portfolio content, and the commercial flag enabled for review. It stores test uploads under `output/portfolio-v5`.

Run the Flask suite with `python -m pytest -q`. Run the JavaScript suite with `node --test tests/playground-v2-unit.cjs`. For Chromium, start the preview and run `node tests/portfolio-v5-browser.cjs` with Playwright installed. `PLAYWRIGHT_MODULE` can point to an installed Playwright package and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can point to local Chrome. In an environment with blocked loopback, set `PORTFOLIO_QA_PYTHON` to the Python executable to route Chromium’s requests through Flask’s test client. Set `PORTFOLIO_QA_AXE` to an installed axe-core script for the accessibility scan.

## Schema and rollback

Git-triggered Vercel deployments are disabled for `codex/portfolio-v5-playful-developer` and `main`. The V5 branch is for code review.

The V5 revision is `a6e9c1d024f5`, after V3 revision `3f568eb4ce21`. The upgrade adds `inquiry_status` with default `new`, and nullable `followup_notes`. Existing IDs, messages, structured inquiry fields and read state are retained. Code that reads the inbox requires both fields even with the commercial offer disabled.

Before a separately approved release, rehearse on a private PostgreSQL branch, verify the intended target, and take a private backup. Apply the migration with `AUTO_SEED=0` and `python -m flask --app run:app db upgrade`. Check `db current` for `a6e9c1d024f5` and verify both fields. Keep the Vercel Git deployment guard in place until the schema and release are approved. Confirm hosting plan eligibility and owner approval before enabling the offer.

For production rollback, restore the previous application deployment and keep the additive columns. The V5 downgrade drops statuses and notes. Use it in rehearsal or during an explicitly approved data loss recovery only.

## Search Console

After the approved release, use a verified URL prefix property for `https://ravi.printeze.in/`. In Sitemaps, submit `sitemap.xml`. After activation, use URL Inspection on `/services/web-development` and optionally request indexing. The service route already uses a dedicated title, description, canonical URL, Open Graph data, and Service JSON-LD with Ravi as the provider. Its sitemap entry follows the existing offer flag. [Google Search Console setup](https://developers.google.com/search/docs/monitor-debug/search-console-start/) · [Google recrawl instructions](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)

## Review limits

The supplied attachment was the written PRD. The master mockup image was absent, so the visual comparison against that image remains open. The preview uses checked-in data and cannot confirm which media or editorial records are currently published in production. Cloudinary transformation and persistence behavior is covered by local tests. A real Neon or Cloudinary production operation is outside this review.

## QA evidence

| Check | Result |
| --- | --- |
| Flask regression suite | 92 passed, including Cloudinary, URL validation, admin access and private follow-up |
| JavaScript unit suite | 8 passed |
| Chromium responsive matrix | 98 checks across seven widths from 320 to 1920 px, two themes and seven routes |
| Chromium interactions | Autoplay, arrows, keyboard, pause and resume, touch swipe, circuit movement, service animation, Escape, wizard validation and back navigation, isolated CSRF submission, reduced motion, and no JavaScript |
| axe-core | Zero automated violations on the five audited pages |
| Local mobile Lighthouse | Performance **95**, accessibility **100**, SEO **92**, LCP **2.8 s**, CLS **0**, total blocking time **30 ms** |
| SQLite migration rehearsal | Upgrade, downgrade and re-upgrade retained the original message and structured fields. Downgrade removed only the new workflow fields. |
| PostgreSQL migration | Upgrade and downgrade DDL compiled offline. Execution against a private PostgreSQL instance remains to be verified. |

The evidence is in `output/portfolio-v5`, including full-page screenshots at 1440 and 390 px, a short WebM recording, browser results, and Lighthouse JSON. Chromium ran through the Flask test client because direct loopback was unavailable to Chromium in this workspace.

The simulated LCP missed the 2.5 s target. The Lighthouse SEO score missed 95 because its separate network fetch could not reach `robots.txt` through the bridge. The Flask regression suite covers the endpoint directly. Field INP requires real visitor measurements. This review produced local responsiveness measurements only.
