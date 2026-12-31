# Build in Motion

## PR #6 review fixes

The Flask views match `main` at `d0cb840`. The homepage uses its original CMS context for category filters, the featured grid and expandable skill notes. The grid and slideshow share one set of cards. The grid remembers its category and expansion state when switching layouts. Without JavaScript all featured cards remain available. The reel reserves separate space for the header, image and navigation in portrait and landscape.

The homepage skips `inner-pages.css`. The total uncompressed stylesheet size in the mobile audit fell from 141,900 to 98,739 bytes. The processor, orbit, signal field, interactive cards and motion preferences remain in place.

Local Lighthouse 12.8.2, Chrome 159, simulated throttling, medians of three cold runs per column on the same disposable Flask fixture. The comparison starts at the reviewed BUILD IN MOTION commit, not at main. The two batches were run separately.

| Metric | Mobile at `9797825` | Mobile after fixes | Desktop after fixes |
|---|---:|---:|---:|
| Performance | 91 | 94 | 97 |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 |
| First contentful paint | 2.161 s | 1.834 s | 0.679 s |
| Largest contentful paint | 3.191 s | 2.966 s | 0.902 s |
| Total blocking time | 0 ms | 2 ms | 0 ms |
| Cumulative layout shift | 0 | 0 | 0 |

Mobile LCP is still 466 ms above the 2.5 s target. These are lab measurements. The Vercel guard keeps Git deployments disabled on both main and the feature branch. No migration is required.

## Original review at `9797825`

The following historical notes compare the original redesign against `4e7b3cc` on `codex/portfolio-mobile-performance`.

## What changed

* `app/templates/base.html`, `index.html` and `app/static/css/home.css` coordinate the early image request, processor layers, full CMS name, role, verified toolkit, project reel, services and direct résumé download. There was no verified portrait in the public assets.
* `app/templates/_cinematic_showcase.html` promotes PrintEze within the existing featured set. The remaining cards retain their relative order. The screenshot, title and case-study action go to the internal story, separately from external links.
* `app/templates/projects/detail.html` and `about.html` group evidence alongside the introduction. `app/static/css/studio.css`, `cinematic.css` and `portfolio-v5-static.css` style the shared shell, both themes, catalogue, skills, contact, résumé, footer, and the script-free layout.
* `app/static/js/home.js`, `studio.js`, `portfolio-v5.js` and `cinematic-scene.js` manage decorative motion, project interaction and lifecycle. `notebook.js` restores focus after returning to the top. `theme-init.js` applies the new browser color before first paint.
* `app/static/images/studio-grain.svg` is a small, original, procedural texture. `tests/portfolio-v5-browser.cjs` covers the processor and field, screen widths through 1920 and the hero actions.

### Provenance and fallback

The transparent processor WebPs (480 and 960), studio frame WebPs, Space Grotesk, and public résumé assets already exist in this repository. The 480 source is capped on narrow phones. A single processor file serves both themes at a given size. The artwork is an image with CSS depth and a moving SVG trace. A canvas draws a separate projected wave surface on capable desktops. No portrait synthesis, third-party assets, new analytics, CDN, audio, or 3D runtime. Native scroll, CSS, Web Animations and IntersectionObserver handle the choreography. The existing vendor files remain in place but the pages no longer request the optional animation libraries.

Project media uses the existing CMS first, then the existing captures in `app/static/images/projects/`. PrintEze, Your Home, Printezy.shop, and the portfolio were captured from live sites in the earlier redesign. Bookloom, Connectra, ZaraTech, and the GenVilla blog are local previews. CampusTrack uses demo data. Missing media keeps its original letter or technical fallback. No new project, credential, client, portrait, or achievement was added.

## Contract and acceptance checks

| Area | Observations |
|---|---|
| A01–A03, A14 | Public routes, expected 404, anchors, skip target, mobile menu, Escape, focus return, back-to-top, history and projects → résumé → contact. The historical ghost screen did not reproduce. |
| A04–A07 | The original Flask category requests, zero/one/many counts, gallery title and preview links, active Work state, and immediate Falcon Eye navigation were already implemented. Keyboard, touch, history, both JS states, all eight fixture cases, previous/next links, notes, slide controls, and the reel were checked. |
| A08 | Stack alias handling and credential empty state already existed. The grid keeps aliases, filters, evidence and disclosure paths. Playground, skills, FAQ and credential regression checks use the local test suites. |
| A09–A10 | Existing form fields, CSRF, honeypot, submit state, email input type, subject labels, error recovery and duplicate suppression retained. Tested all seven website services and eight project prefill links in local fixtures. No real message sent. |
| A11–A12 | Existing selectable summary and V3 preview retained. Checked attachment and inline byte identity. Existing `portfolio-theme` and `portfolio-motion` values retained with light, dark, full, reduced, and off behavior. |
| A13, A15–A16 | 320, 360, 390, 414, 768, 1024, 1101, 1280, 1440 and 1920 CSS px. Additional 568 × 320 landscape, 720 × 450 reflow and 200% root text size checks. Gated image and script loading, missing canvas, offscreen field, script-free routes and a touch path at 4× CPU slowdown. |
| A17–A20 | Results below. The existing deployment guard, backend, dependency files, forms, URL structure, schema, email and admin code have no diff against the baseline. |

The home anchors include `main-content`, `projects`, `services`, `process`, `skills`, `about`, `experience`, `certificates`, `faq` and `contact`. The optional website page and its anchor remain conditional. Existing service values are `business`, `portfolio`, `ecommerce`, `redesign`, `custom_web_app`, `api_automation` and `hosting`. The standard form retains `web-apps` and the other original aliases. Website and project links keep the existing inquiry query and project slug. No new parameters.

## Verification record

The original branch passed 96 Python and 8 playground tests. A browser baseline timed out waiting for slideshow rotation. A repeat run showed the deck stationary with notes closed and the pointer away. An unmatched enter event could leave the stored hover flag set. The fix checks current hover, focus, notes and visibility at rotation time and resets on history restoration. Four additional Chromium sessions verified an unmatched enter, a genuine hover, keyboard focus, open notes and resumption.

The initial redesign scan found low contrast on three light theme action types. The final version pairs the ink background with light text and inherits the surrounding heading font on project links. A missing destination on the inactive reel link was also fixed. A working catalogue link is present in the HTML before script initialization.

### Reproduction

Use the repository's existing virtual environment, a local Chrome executable and the existing Playwright and axe installations. Set `FLASK_SKIP_DOTENV=1`. The browser script runs the in-process `tests/portfolio_v5_preview.py --bridge` test application. For manual review use the same fixture without `--bridge`. Do not run the form tests against a hosted URL.

```powershell
$env:FLASK_SKIP_DOTENV = '1'
.venv/Scripts/python.exe -m pytest -q --tb=line -p no:cacheprovider
node --test tests/playground-v2-unit.cjs
$env:PORTFOLIO_QA_PYTHON = (Resolve-Path '.venv/Scripts/python.exe').Path
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:PLAYWRIGHT_MODULE = (Resolve-Path 'output/vercel-qa/node_modules/playwright').Path
$env:PORTFOLIO_QA_AXE = (Resolve-Path 'output/master-qa/lighthouse/node_modules/axe-core/axe.min.js').Path
$env:PORTFOLIO_QA_OUTPUT = 'output/reel/after-suite'
node tests/portfolio-v5-browser.cjs
# Run the skills suite only with tests/skills_browser_server.py running separately on 5001
node tests/skills-browser.cjs
git diff --check
```

* Python test suite passed 96 tests. Playground passed 8 tests. The standalone skills browser suite passed all four groups including the isolated admin fixture.
* Browser suite passed 160 route/theme/width checks plus the interactive scenarios. The axe audit returned zero violations across 18 route/theme scans. These automated checks do not establish full WCAG conformance.
* Additional local probes checked skip focus and return to the header, 4× CPU throttling, offscreen animation pause, project inquiry links, zoom layouts, image decoding, and PDF equivalence. Disposable HTML/JS probes and captures are in the ignored local review folder, separate from the implementation.
* Review assets on this machine are in `output/reel/review.html`, `output/reel/before/`, `output/reel/final/`, and `output/reel/after-suite/browser.json`. Desktop and mobile screenshots were reopened after capture. Each pair uses the same viewport and local content. The catalogue order comes from the fixture. The homepage intentionally promotes PrintEze.
* Local Lighthouse used `node output/homepage-redesign/lighthouse/run-lighthouse.cjs` with `PORTFOLIO_LIGHTHOUSE_TARGET=http://127.0.0.1:5025/`, forms `mobile,desktop`, one repeat, labels `motion-before` and `motion-verified`. The QA tools under output are existing local tooling and are not runtime dependencies.

## Measurement

Lighthouse 12.8.2, Chrome 159, simulated throttling, one cold lab run per profile and version on the same local Flask preview. Treat changes as directional. The test server delivers uncompressed assets. No deployment settings were changed.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|
| Performance | 87 | 91 | 99 | 100 |
| Accessibility | 100 | 100 | 100 | 100 |
| Best practices | 100 | 100 | 100 | 100 |
| SEO | 92 | 100 | 92 | 100 |
| FCP (ms) | 2248 | 2146 | 516 | 471 |
| LCP (ms) | 3672 | 3219 | 894 | 707 |
| Speed Index (ms) | 2276 | 2146 | 591 | 533 |
| Total blocking (ms) | 25 | 3 | 0 | 0 |
| Layout shift | 0 | 0 | 0 | 0 |

Mobile LCP remains 719 ms above the proposed 2.5 s target. Mobile Speed Index changed by -130 ms. Render-blocking styles and uncompressed local transfers remain worth investigating. The earlier image optimization pass scored 91 mobile and 100 desktop with 3.19 s mobile LCP. The final interaction suite recorded 152 ms as its longest observed event duration. These are lab results. They do not establish a real-user INP, frame rate or field percentile.

Sizes below sum Node zlib gzip bytes for the homepage's five common style files and five initial scripts including the theme bootstrap, counted separately per file. Optional vendor bundles are excluded from both rows.

| Budget | Before | After | Change |
|---|---:|---:|---:|
| Initial JS | 12,421 B | 10,871 B | −1,550 B |
| CSS | 34,027 B | 35,270 B | +1,243 B |
| Largest hero WebP | 175,564 B | 65,718 B | −109,846 B |
| Phone WebP | 60,628 B | 22,156 B | −38,472 B |

## Limits and rollback

This is local verification in Chromium. Physical phones, Safari, Firefox, OS-level assistive technology, background-tab suspension and a real GPU context failure were not independently verified. The missing-canvas path was simulated. Screen-size checks used emulation, narrower CSS viewports and enlarged root text. Production records, private CMS assets and external site availability were not audited. The eight fixture projects are not a count of the live catalogue.

For rollback, review the focused frontend diff against `4e7b3cc` including this note and the new texture. Once committed separately, revert only that frontend commit on a review branch and rerun the fixture suites. No data migration, server change, or release action is part of this work.
