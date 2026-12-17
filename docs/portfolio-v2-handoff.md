# RAVI.EXE v2 implementation handoff

Reviewed on 16 December 2026. Baseline: `e4ef8cd`. This is a local implementation in the existing Flask repository, not a production deployment. The owner-supplied PRD is the authority for the new career and project facts; the named private resume PDFs were not independently opened or published during this work.

## Result

The cream/green/lime portfolio now has animated SVG circuit contours, flowing signal strokes, a shifting glow and an orbit. The initial v2 grid was too faint and slow to read as motion; this follow-up replaces it and consolidates seven accumulated public stylesheets into `workbench.css`. The header has no motion button. A persistent **Background animation On/Off** setting lives in the footer, honors reduced motion and pauses while the document is hidden. There is no canvas, new animation framework, continuous JavaScript frame loop, tracking or remote terminal execution.

The hero is shorter, with fewer repeated identity rows and a compact developer lab. The featured-work area now shows one large project at a time, with six named selectors, category filters, native swipe/keyboard navigation and illustrated workflows. The old paper-edge card effects no longer load. Case-study context/source notes remain available in an expandable section below the main project information. This visual follow-up makes no database changes.

The existing home order remains hero/lab, services, featured work, short about, process, FAQ, toolbox, certificates and contact. The lab still supports three-hit bug squashing, keyboard tabs and a text-only allowlisted terminal. Recruiters can use the work/contact/resume paths without interacting with the toys. Body copy is generally 16px, with smaller secondary metadata, local Space Grotesk and system fallback fonts; the remote Google Fonts stylesheet was removed.

Approved public profile data now covers Software Developer at Avgova Solutions, Bengaluru, PrintEze founder experience, GenVilla internship dates and expected 2027 graduation. The PrintEze case describes the QR/request-code/shop-access/document-lifecycle workflow without invented customer metrics or absolute deletion guarantees. Its public product page was verified separately. The portfolio case's old frontend-only stack was corrected. The original six featured projects were reordered only after their exact existing set and order matched the PRD baseline.

The resume link says **Resume available on request** until an actual configured file exists. Missing configured files also fall back to contact. Certificate copy no longer implies that records exist. Resume-reported qualification/achievement text is distinguished from uploaded credential records. Contact validation now has linked errors and a summary; the inquiry privacy wording is present for owner review. Native catalogue category GET forms work without JavaScript, including an accurate no-match state. About-page technology queries now exclude tags used only by unpublished projects.

## Preservation and local content updates

No schema, model, account management, authentication, admin CRUD, upload-validation, session, CSP or rate-limit changes were made. No rows were deleted, no existing import markers reset, and no unrelated files removed. Existing project IDs/slugs, publication and featured flags, thumbnails, gallery records/order, skills/order/visibility, certificate records and account/inbox counts matched the saved preservation manifest after both updates. Existing media file hashes also matched. No real development inquiry was submitted to the working database.

The first explicit dry-run exposed 56 eligible changes and three owner-edited ZARA fields. Those three fields were preserved. An additional versioned review corrected two unchanged technology collections: PrintEze gained the explicit Python tag, and the portfolio's HTML/CSS/Bootstrap collection became Python/Flask/Jinja/SQLAlchemy/HTML/CSS/JavaScript. Custom technology collections are conflicts and remain untouched. No orphan Technology records are deleted.

Two private SQLite/media snapshots are under the ignored `instance/backups/` directory:

- `ravi-exe-v2-20261216-173152-055676` precedes the main content update.
- `ravi-exe-v2-20261216-174314-424711` precedes the technology follow-up.

Snapshot names use UTC. The original `ravi_exe_prd_2026_12_16_v2` marker was retained; the final reviewed revision uses `ravi_exe_prd_2026_12_16_v2_1`. Later profile edits, deletions and feature choices are not overwritten by rerunning this edition. Older import/voice commands also refuse to downgrade an applied v2 edition. Updates never run at application startup.

Local review artifacts are in `output/portfolio-v2/`:

- `content-preview-initial.json`, the complete initial field-level review.
- `content-preview-ravi_exe_prd_2026_12_16_v2_1.json`, the technology follow-up and preserved conflicts.
- `content-apply-log.txt` and `content-stack-apply-log.txt`, explicit apply logs.
- `preservation-manifest.json`, public record references, visibility/order, media hashes and private-table counts only; no message/account contents.
- `responsive-checks.json`, `page-responsive-checks.json`, `link-checks.json`, `measurements.json` and `screenshots/`.

The updater defaults to a dry run:

```powershell
$env:AUTO_SEED = '0'
.venv\Scripts\python.exe -m flask --app run.py upgrade-portfolio-v2
```

Inspect the diff before using `--apply`. That option snapshots local SQLite and configured media before committing eligible changes. It refuses non-SQLite databases; this work did not connect to a production database. A production content rollout needs its own reviewed backup/update procedure. Never reset markers to force replacement of owner edits.

Profile settings, projects, skills, certificates and the resume remain editable through the existing CMS. Services/process/FAQ/status notes remain in `app/portfolio_content.py`. The approved versioned data pack and safe baseline comparisons are in `app/portfolio_v2.py`. There is no new experience editor: future chronology changes should be a separately versioned, diff-reviewed update to `EXPERIENCES`, with a fresh backup and preservation tests.

## Validation

### UI follow-up after owner review

- Full Python suite: **63 passed in 75.01s**. JavaScript behavior suite: **5 passed**, including a new selector/filter/navigation synchronization regression and the existing motion/storage/terminal checks. JavaScript syntax and whitespace checks passed.
- Current home layout checked at **320, 390, 768 and 1440px**, with no horizontal page overflow. About, Contact, Projects and PrintEze case also checked at **320, 768 and 1440px**. Mobile home/contact and desktop layouts were visually reviewed; the home was checked in both themes at 390px. These follow-up checks do not repeat the full original edition's theme/width matrix below.
- The SVG signal's computed offset changed from **−158.501px to −187.023px** across a screenshot capture. The footer switch stopped the signal at **−1255.41px**, which stayed unchanged on the next observation, and enabled motion again. This verifies running and paused rendered animation, in addition to script state.
- Browser interactions checked: three-hit bug victory, terminal `coffee` response, mobile navigation, direct Bookloom selection, Automation filtering, next-project navigation and counter/selected-button updates. No console errors were captured in the final sample.
- Fresh local route smoke checks passed for all 12 published projects and public pages; the admin and missing resume reached their expected destinations and an unknown route returned 404.
- New review images: `output/portfolio-ui-review/screenshots/{desktop-light,desktop-work,mobile-light,mobile-dark}.jpg`. The original v2 screenshots remain as historical evidence.

### Original v2 implementation checks

- Full Python regression suite: **63 passed in 36.50s**. The existing 52 checks remain included, with new preservation, fallback, privacy, contact and native-filter regressions.
- JavaScript behavior: **4 passing Node tests**, covering persistent pause, hidden-tab pause, reduced-motion precedence, unavailable storage, bounded/coalesced pointer frames, touch bypass and bounded text-only terminal output.
- `node --check` passed for all changed scripts. `git diff --check` passed.
- Browser: home checked at **320, 360, 390, 768, 1024, 1440 and 1920px in both themes**, with no horizontal page overflow. Projects, About, Contact and PrintEze case checked at 320, 768 and 1440px in both themes, also without page overflow.
- Browser interactions: joke rotation, three-hit keyboard win/reset, terminal coffee and HTML-like input, service selection, automation filter count, carousel navigation, process steps, persisted pause, mobile-menu focus/Escape and service inquiry prefill worked. No console errors were captured during the final sample. Controlled POST/CSRF/spam/duplicate/rate-limit checks used isolated test databases.
- Local HTTP smoke: all 12 published slugs and general public routes returned 200; unknown route returned 404; admin and unset resume redirected to the intended login/contact routes.
- Approved destinations returned HTTP 200 during this review: [PrintEze](https://printeze.in), [Your Home](https://your-home-flame.vercel.app), [Bookloom](https://github.com/Ravi-Tiwari-23/Book-formatter), [CampusTrack](https://github.com/Ravi-Tiwari-23/campustrack-student-management), [estate_v2](https://github.com/Ravi-Tiwari-23/estate_v2) and [ZaraTech source](https://github.com/Ravi-Tiwari-23/ZaraTech-blog_page). This checks availability, not every product operation or continued uptime. No private print documents or live customer queues were exercised.

Reproduce with the project virtual environment and a fresh test directory:

```powershell
.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --basetemp=pytest-tmp-v2-review
node --test tests/playground-v2-unit.cjs
node --check app/static/js/theme-init.js
node --check app/static/js/notebook.js
node --check app/static/js/playground.js
```

### Performance observations

These are measurements, not a Lighthouse score or Core Web Vitals result. Compared with tracked `e4ef8cd` source, home CSS totals **145,033 → 47,759 raw bytes** and **32,016 → 10,930 per-file gzip bytes**. The current page loads one stylesheet. The first v2 edition had grown to 161,839 raw CSS bytes before this consolidation. Four home scripts total 19,682 → 23,700 raw bytes and 7,061 → 8,019 gzip bytes. The whole `playground.js`, including all lab/gallery behavior, is 3,912 gzip bytes. No dependency was added. The original branded Open Graph PNG is 34,261 bytes and is not a hero image.

Five unthrottled local HTML requests took 394.15, 99.64, 77.57, 73.80 and 75.08ms; median 77.57ms. These were collected while regression tests ran, include a cold first request and do not measure browser rendering or public-network behavior. Current HTML response was 58,059 bytes. Browser performance/trace APIs were unavailable through the review surface, so LCP/CLS/INP remain unmeasured. No claim is made that production performance improved. Recheck under realistic mobile/network conditions before launch.

### Remaining review limits and owner decisions

- Select and approve the exact general-purpose resume PDF. No company-targeted private resume was published.
- Supply genuine credential imagery/details if desired. There are still no active certificate records; no IDs, dates or verification links were invented.
- CGPA and phone remain omitted. Confirm the publishing aliases and PrintEze versus Printezy.shop naming before changing those historical records.
- Three owner-edited ZARA fields remain unchanged: short description, overview and architecture. They contain broader AI claims than the conservative PRD summary and need source review; this edition did not invent or overwrite those claims.
- Confirm the inquiry handling/retention practice behind the displayed notice before public launch. No notification integration was added; the stored inbox remains the source of truth.
- Confirm the domain before launch. Canonical/og:url remain request-host based; `ravi.velox0.com` was not asserted as a verified deployment. A candidate branded preview image is included. Person/ProfilePage structured data and an experience editor are deferred P1 work.
- Actual physical devices, screen-reader workflows, 200% browser zoom and production-like Core Web Vitals still need verification. The preview surface did not expose working zoom/trace controls. Responsive emulation is not a physical-device or accessibility certification. Reduced motion/visibility/storage branches were exercised with the real script in isolated JS tests.
- Production configuration, HTTPS cookies, ProxyFix trust, shared limiter storage, PostgreSQL migration history, persistent resume/media storage and monitored inquiries require deployment-specific checks. No production configuration file, deployment or remote database was changed.

## Exact changed files

| Area | Files |
| --- | --- |
| Content and rendering context | `app/portfolio_v2.py`, `app/portfolio_content.py`, `app/__init__.py` |
| Public routes | `app/main/routes.py` |
| Public style and scripts | `app/static/css/workbench.css` (current public stylesheet), `app/static/css/playground.css` (original v2, kept in Git history), `app/static/js/theme-init.js`, `app/static/js/notebook.js`, `app/static/js/playground.js` |
| Identity assets | `app/static/images/favicon.svg`, `app/static/images/ravi-exe-preview.png` |
| Shared public templates | `app/templates/base.html`, `app/templates/_running_grid.html`, `app/templates/_playground_hero.html`, `app/templates/_client_sections.html`, `app/templates/_delivery_process.html`, `app/templates/_project_row.html`, `app/templates/_project_cover.html`, `app/templates/_skills.html` |
| Page templates | `app/templates/index.html`, `app/templates/about.html`, `app/templates/contact.html`, `app/templates/projects/index.html`, `app/templates/projects/detail.html`, `app/templates/errors/error.html` |
| Tests | `tests/test_portfolio_v2.py`, `tests/playground-v2-unit.cjs`, `tests/test_public.py`, `tests/test_client_portfolio.py`, `tests/test_certificates.py`, `tests/test_project_links.py` |
| Local review helpers | `scripts/preview_portfolio_v2.py`, `scripts/check_portfolio_links.py`, `scripts/measure_portfolio_v2.py`, `scripts/build_share_card.py` |
| Documentation and backup exclusion | `README.md`, `docs/portfolio-v2-handoff.md`, `.gitignore` |

Existing unrelated `output/resume/` and the website-report artifacts were retained. Models, migrations, admin/auth routes, requirements, config.py, run.py and deployment files are unchanged.

## Rollback

Stop the owned local preview before restoring data. First snapshot the current database/media again so later legitimate edits can be recovered. Choose the main-update backup to return to pre-v2 content, or the later backup to undo only the technology follow-up. Restore the chosen SQLite file to the configured local database location, with the matching code version. Do not merge a stale snapshot over later owner work without reviewing the difference. Existing media was unchanged by these updates, so restoring media is normally unnecessary; keep the copies as recovery evidence. Revert only the listed implementation files through a focused version-control review, preserving unrelated working files. Do not use broad reset or delete commands.

Local preview: [http://127.0.0.1:5000/](http://127.0.0.1:5000/). No production deployment was performed. Publishing the source to GitHub does not apply local database changes to a hosted database or establish that a deployment is live; content rollout remains an explicit, separately reviewed operation.
