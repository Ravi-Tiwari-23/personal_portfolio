# Portfolio frontend refactor

The local preview uses an in-memory SQLite fixture. The work is based on `9e4ccd1`, whose tree matches the approved cinematic merge `00e117e`. Production was used only for public baseline reads.

## Change map

| File | Requirement | Change |
| --- | --- | --- |
| `app/static/css/cinematic.css` | P0 navigation, responsive design, accessibility | Remove the cross-document root snapshots. Set shared heading scales, gutters, spacing, anchor offsets and control sizes. Style the project grid, experience and résumé summary. |
| `app/static/js/notebook.js` | P0 gallery and navigation, P1 contact | Remove pre-submit gallery DOM filtering. Resolve homepage location from the sticky header and scroll position, transfer mobile anchor focus, and guard repeated contact submission after wizard validation. |
| `app/static/js/portfolio-v5.js` | C, F, I | Present the first four featured cards with an expandable remainder. Category filters can still find every featured card. Preserve slideshow and stack behavior. |
| `app/static/js/cinematic-scene.js` | A, I | Switch the Canvas to event-driven drawing when its hero is offscreen. |
| `app/templates/base.html` | P1 current navigation | Mark Work on gallery and case studies, About, Contact and Résumé on their pages, and matching section links on the homepage. |
| `app/templates/index.html` | A, B, C, G | Prioritize the project grid, add the existing résumé download and a verified experience summary, reorder sections, and clarify services and recruitment links. |
| `app/templates/_cinematic_showcase.html` | C, I | Keep the full slideshow and defer below-fold images. |
| `app/templates/_v5_project_card.html` | P1 links, C | Point cover and title to the internal case study. Keep explicit external actions. |
| `app/templates/projects/index.html` | P0 filters, P1 result grammar | Render the server-selected category and the count for zero, one or multiple results. |
| `app/templates/_project_row.html` | P1 links, C | Use internal cover/title links and a compact card with existing media or a labeled illustration. |
| `app/templates/projects/detail.html` | D | Move the real challenge and approach up, keep the details and evidence links, and compact the introduction. |
| `app/templates/about.html` | E | Link directly to the existing data-driven experience and education timeline. |
| `app/templates/_v5_stack.html` | P1 aliases, F | Group the Node.js and Express display aliases when the combined entry exists, prioritize verified core tools, and retain technical evidence in the disclosures. |
| `app/templates/_v5_certificates.html` | P2 credentials | Show a truthful empty state with the same anchor. Keep the disclosure for published certificates. |
| `app/templates/contact.html` | P1 inputs, G | Type the email input and expose autofill, required indicators, associated validation, and submission status. |
| `app/templates/resume.html` | H | Add a selectable professional summary for the bundled V3 while preserving its preview and PDF actions. |
| `tests/portfolio-v5-browser.cjs` | Regression coverage | Exercise the gallery, links, navigation, viewport layouts, contact and disclosures in isolated Chromium. |
| `tests/test_certificates.py`, `tests/test_portfolio_v2.py`, `tests/test_project_links.py`, `tests/test_website_inquiry.py` | Template contracts | Verify the intended empty state, section order, internal project links and retained service URL. |

## Defects and scope boundaries

- CSS opted every public page into a root view transition. Both the old and new snapshots retained partial opacity in the same interval. The refactor removes that overlap path and keeps the individual scene and carousel animations. The original visual overlap was reported in the brief. Its exact frame was not captured in baseline recording.
- On the live gallery at 1363 × 936, the Geospatial analytics button hid 11 of 12 cards synchronously before the form completed its GET. The production result was Falcon Eye with “1 things I’ve been building.” The wrong E-commerce click did not independently reproduce. The local code now relies on one server-rendered GET view throughout. The selected category, URL, history and case-study links come from that view.
- Live baseline Email used type text. The new email and name markup preserve the original WTForms definitions and wire format.
- Hireflow was absent from the live gallery and from the reviewed source catalogue. Featuring it requires an owner-approved published CMS record and any authentic media. Existing projects, including Printezy.shop, remain in the catalogue. The HTML résumé is a summary of verified facts. It leaves the exact V3 document available in full.
- Experience records are available on About. The homepage uses three facts from the already approved public profile and links to the timeline. It makes no new context or storage assumptions.
- The frontend refactor leaves backend Python, routes, form definitions, auth, CMS, inbox and delivery, migrations, settings, résumé assets and endpoints, secrets, environment, dependencies, and deployment configuration untouched. No production release, production data write, or real contact submission was made. A separate commit disables Vercel Git previews for the review branch.

## Review

Run `git diff --check`, `git diff --stat`, and `git diff -- app tests docs` from the repo. To compare without changing the working tree, use the clean `git archive` snapshot under `output/frontend-refactor/baseline` or inspect `git show HEAD:<path>`. Review or reverse the focused frontend hunks with a patch rather than resetting the working tree.

Start a local preview with `python tests/portfolio_v5_preview.py` and open `http://127.0.0.1:5025/`. Use `python -m pytest -q -p no:cacheprovider`, `node --test tests/playground-v2-unit.cjs`, and `node tests/portfolio-v5-browser.cjs` for verification. Browser bridge and axe configuration are in [the existing handoff](portfolio-v5-handoff.md). Test inquiries go only to the isolated fixture.

## Verification

| Check | Status | Evidence |
| --- | --- | --- |
| Flask routes, auth, CMS, contact inbox and unsafe input, stored résumé fallback, empty and populated credentials | PASS | 96 tests before changes and 96 after the functional refactor. Flask used isolated test fixtures. |
| JavaScript unit tests | PASS | 8 tests for project controls, interaction, motion, and the text-only terminal. |
| Responsive route rendering | PASS | 128 Chromium combinations across eight routes and the light and dark themes at 320, 360, 390, 414, 768, 1024, 1280, and 1440 CSS pixels. The expected error route returned 404. |
| Public gallery navigation | PASS | All fixture categories and all fixture case studies exercised. Six fast Falcon Eye attempts covered mouse and keyboard in Full, Reduced, and Off. Back and reload restored the active category and count. Also verified native filtering with JavaScript disabled. |
| Motion, navigation and contact | PASS | Desktop animation and autoplay, mobile swipe, reduced/off motion, FAQ, stack filters, Escape, service preselection, alternate contact mode, and a duplicate submit yielding one POST in the fixture. Retained honeypot, CSRF, and invalid submission checks run in the Flask suite. |
| Portrait, landscape and reflow | PASS | No horizontal overflow across 16 checks. Reflow used a 320 CSS-pixel viewport at device scale 2 as a 200% equivalent. |
| Mobile Lighthouse | PARTIAL | Baseline **95 / 100 / 100** for performance, accessibility and SEO. The standalone final run was **94 / 100 / 100**. LCP went from 2.64 s to 2.76 s, above the 2.5 s target, with CLS at 0 and TBT from 44 ms to 0 ms. The earlier concurrent implementation run scored 77, with 670 ms TBT. Local simulated mobile lab results do not establish production field INP. |
| Production smoke tests after the change, Safari, Firefox, assistive technology | SKIPPED | The refactor was not deployed. Browser verification used Chromium and automated accessibility tooling. |

Evidence under the ignored `output/frontend-refactor/` directory includes `browser.json`, `reflow.json`, `axe-final.json`, and the three Lighthouse JSON reports. The live desktop baseline screenshots are `before-home.png` and `before-work.png`. The isolated updated preview is shown in `hero-1440.png`, `hero-390.png`, and `after-work.png`. Live and fixture screenshots may show different approved CMS records.

The code and test patch is `output/frontend-refactor/frontend-refactor.patch`. To check whether you can reverse it cleanly, use `git apply --reverse --check output/frontend-refactor/frontend-refactor.patch`. Apply the reverse only if you intend to undo the refactor and the check succeeds. The handoff itself is a separate Markdown file.

The final focused Chromium rerun found zero axe violations across six pages in both themes. It also verified the résumé image, inline PDF headers, original filename, and downloaded bytes. These checks complement the earlier full interaction run.
