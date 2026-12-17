# Portfolio QA master report

## Scope and release gate

Audit baseline: Git commit `6f20315`, branch `main`. Production checks used public GETs, DNS and TLS inspection. Database checks used a read-only transaction. Browser and write-path tests used disposable local data. Local changes are pending review. PrintEze AWS, DNS, Vercel configuration and production content were outside change scope.

## Architecture

| Layer | Components |
| --- | --- |
| Runtime | Python 3.12, `run:app`, Flask application factory in `app/__init__.py`, Vercel entry point in `pyproject.toml`; requirements mirrored in two manifests |
| Public routes | `main`: /, /about, /contact, /resume/download, /media, /robots.txt, /sitemap.xml. `projects`: catalogue and published project detail. Flask static route serves CSS, JS, fonts and images. |
| Admin routes | `auth`: /admin/login and POST logout. `admin`: protected dashboard, projects, gallery, skills, certificates, messages, settings and résumé. No experience editor route. |
| Rendering | Jinja templates and workbench.css; notebook.js handles site navigation and theme, playground.js handles gallery, game, terminal and motion, skills.js handles skill expansion. Admin has separate assets. |
| Data | PostgreSQL via psycopg and SQLAlchemy, SQLite locally. Projects have gallery children and a many-to-many relationship with technologies. Users, experiences, skills, certificates, contact messages and site settings are independent tables. Alembic tracks schema revisions. |
| Authentication | Werkzeug password hashes, Flask-Login, a cleared session at login, CSRF protection and configured secure cookie attributes. Flask-Limiter storage is configurable; defaults to process memory. |
| Media | Pillow validates and normalizes image content; Cloudinary uploads provide persistent hosted URLs. Certificates retain public IDs. Hosted résumés use Cloudinary raw uploads; local development can serve a filesystem PDF. Vercel scratch paths use its temp directory. |
| Host configuration | Vercel Flask deployment linked to GitHub as described by PRD; Cloudflare authoritative DNS, CNAME to Vercel. Key settings: DATABASE_URL, SECRET_KEY, AUTO_SEED, SESSION_COOKIE_SECURE, CLOUDINARY credentials, RATELIMIT_STORAGE_URI and optional CANONICAL_ORIGIN. |

## Observed production state

Both portfolio hosts and the independent PrintEze apex returned HTTPS 200 with certificate validation enabled. The portfolio subdomain redirected HTTP to HTTPS with 308. Public case studies from the sitemap returned 200. The contact GET, catalogue, About, CSS, JavaScript, font, robots and sitemap returned 200. The missing-page probe returned 404, unauthenticated admin redirected, and the résumé route returned 302. No production contact submission or upload was made.

Cloudflare nameservers and the publicly visible Vercel CNAME were observed. The result is consistent with DNS-only routing; the Cloudflare dashboard setting was not inspected. The login response exposed Secure, HttpOnly and SameSite=Lax cookie attributes without collecting cookie values. The alternate deployment returned a self-referential canonical URL before the local fix.

## Database and storage

The Neon connection from local configuration matched the historical baseline: 12 projects, 16 skills, 4 experiences, 41 technologies, 65 associations and 24 site settings. The transaction reported read-only mode, with 26 indexes and Alembic revision `c91a7f4d2b63` (repository head). The client was configured to require TLS; server-side `pg_stat_ssl` did not show TLS for the observed backend leg. That signal alone does not prove the full pooler transport path or that this database is the one bound to Vercel. The configured Cloudinary account passed a read-only authentication ping. Production media uploads, PDF delivery, replacement, and redeployment persistence still need an authorized staging or production verification.

## Functionality, accessibility, and performance

See the [test matrix](TEST_MATRIX.md) for actual execution, the [performance report](PERFORMANCE_REPORT.md) for measured baselines, and the [security audit](SECURITY_AUDIT.md) for source findings and limits. Responsive tests cover layout, console exceptions, titles and image alt presence; they do not establish WCAG 2.2 AA or screen-reader compatibility. No privileged Vercel logs, deployment settings, production administrator session or Cloudflare dashboard access was used.

## Repository observations and release recommendation

The old animation assets are absent from active templates. The surviving homepage uses workbench.css and bundled local scripts. Python dependencies have a dual-manifest maintenance risk; click is declared in pyproject.toml and comes via Flask locally. A second migration helper targets the app-configured database, so use the documented guarded migration utility instead. Do not infer deployment build reproducibility or settings from the source alone.

**INSUFFICIENT EVIDENCE.** Public availability and isolated regression evidence are positive. Release acceptance still requires dependency remediation where applicable, verified deployed configuration, and representative persistent media and database workflows in an authorized environment. See the [production checklist](PRODUCTION_CHECKLIST.md).

## Final dashboard

- **252 attempted, 251 passed, 0 failed, 1 blocked after attempt.** Three more privileged checks were blocked before execution, and two tracked checks were not executed. See the counting rules and caveats in the matrix.
- **12 findings, 0 P0 and 1 P1.** Six verified local fixes and six open findings. Production rollout of tested fixes is still pending.
- **85% backend statement coverage.** The isolated PostgreSQL integration also verified the deployed migration chain against a disposable database and tested refusal of a second import.
- **Lighthouse mobile: 59 performance, 96 accessibility, 100 best practices and 100 SEO.** LCP 2.275 s and CLS 0. The lab TBT of 8,340 ms remains a performance concern. No field INP result.
- **Dependency security:** the revised dependency scan found no known advisories. Production package versions, live Cloudinary media persistence, authenticated production CMS operations, and Vercel logs still need verification.
