# Test matrix

Counts in the executive dashboard use final runs only. Baselines and reruns are evidence, not extra cases. An HTTP check covers a response and does not count as a full authenticated workflow.

| ID | Feature and preconditions | Steps / expected result | Result and evidence |
| --- | --- | --- | --- |
| PY | Isolated Flask fixtures | Run full pytest regression with coverage | Baseline 68 passed; final result below. |
| JS | Node script | Run playground suite for filters, slide order, pause, reduced motion and terminal | Pass, 8 tests. |
| HTTP-01–03 | Three public HTTPS origins | Fetch each root; expect 200 and valid TLS | Pass, all three returned 200. |
| HTTP-04 | Portfolio HTTP redirect | Fetch HTTP; expect HTTPS location | Pass, 308. |
| HTTP-05–16 | Published routes, assets and error handling | GET About, Projects, Contact, Résumé, robots, sitemap, admin, login, CSS, JS, font and missing path | Pass response checks; résumé and unauthorized admin 302, missing route 404, remainder 200. `production-http.txt` |
| HTTP-17–28 | Sitemap published projects | GET each case study; expect 200 | Pass, all 12. `cases-http.txt` |
| DB-01 | Locally configured Neon, approved read-only query | Check read-only state, counts, indexes and revision | Pass, expected counts and repo head. `neon-readonly.txt` |
| CLOUD-01 | Local Cloudinary configuration | Authenticated read-only ping | Pass. `cloudinary-readonly.txt` |
| BR | Isolated content server | Browser matrix and interactions, detailed in `browser.json` | See final results below. |
| DEPL-01 | Privileged Vercel access | Confirm env presence, build and runtime logs, Git integration | Blocked, no dashboard access used. |
| DEPL-02 | Dedicated hosted test content | Verify post-deploy writes, image/PDF delivery, persistence and logged-in admin | Blocked pending authorized staging or production test. |
| DEPL-03 | Cloudflare dashboard | Confirm proxy setting and exact assigned Vercel target | Blocked for dashboard comparison; public DNS verified. |
| A11Y-01 | Assistive technology and representative content | Screen reader and manual WCAG 2.2 AA review | Not executed. |
| EXT-01 | External project and social links | Inspect known link destinations end to end | Not fully executed; URL safety and stored links covered by pytest. |
| DATA-02 | Field performance telemetry | Measure real-user INP and percentiles | Not executed; no field telemetry provided. |

Evidence folder: `output/master-qa/` (ignored). Reproduce Python with `pytest -q -p no:cacheprovider --cov=app --cov=config --cov=scripts.migrate_sqlite_to_postgres` and JavaScript with `node --test tests/playground-v2-unit.cjs`. Browser harness in the evidence folder uses Playwright and a disposable Flask server at port 5019.

## Final execution

| Group | Passed | Failed | Blocked after attempt |
| --- | ---: | ---: | ---: |
| Flask and migration unit/regression suite | 74 | 0 | 0 |
| Node interaction suite | 8 | 0 | 0 |
| Chromium, Firefox and WebKit matrix (8 viewports × 5 pages × 3 engines) | 120 | 0 | 0 |
| Browser interaction checks (game, terminal, theme, filter, reduced motion) | 5 | 0 | 0 |
| Existing skills and admin browser suite (reported groups) | 4 | 0 | 0 |
| Public HTTP and redirect checks | 28 | 0 | 0 |
| Read-only Neon and Cloudinary checks | 2 | 0 | 0 |
| Local PostgreSQL migration integration | 1 | 0 | 0 |
| External destination checks | 7 | 0 | 1 |
| Patched dependency rescan and marquee accessibility recheck | 2 | 0 | 0 |
| **Total attempted** | **251** | **0** | **1** |

Three additional privileged checks were blocked before execution (DEPL-01–03), for four blocked overall. Two separately tracked checks were not executed (A11Y-01 and DATA-02). Performance scores are recorded as measurements, outside the functional test count. LinkedIn returned 999 to the automated checker; the other seven approved destinations returned 200. This does not demonstrate a broken LinkedIn profile.

Final Python run used Flask 3.1.3, Pillow 13.0.0 and python-dotenv 1.2.2. Statement coverage was **85%** (1,249 of 1,470 statements) across app, config and the migration utility. Main gaps are initialization/content commands, some admin mutations and PostgreSQL script branches. The separate PostgreSQL integration applied the full Alembic chain to a disposable database, copied synthetic records, preserved an association, verified the next generated ID, refused a populated target on rerun and confirmed unchanged source bytes.

The browser matrix exercised 320×568, 375×812, 390×844, 430×932, 768×1024, 1366×768, 1920×1080 and 2560×1440. All matrix requests returned 200 with no horizontal overflow, missing image alt attributes on rendered elements or captured JavaScript page exceptions. Captures are in `output/master-qa/home-390.png`, `home-1366.png` and the copied skills/admin screenshots. These checks do not cover every interaction in all three engines.
