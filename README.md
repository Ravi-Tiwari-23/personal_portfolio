# Ravi Tiwari — Portfolio & Project CMS

A production-oriented Flask portfolio with an editorial public experience and a focused private admin dashboard. It includes project case studies, publishing controls, secure contact storage, résumé replacement, image uploads, profile settings, SEO endpoints, responsive interaction, and reduced-motion support.

## Public design

The public portfolio uses a cream/green/lime engineering workbench: local Space Grotesk typography, animated SVG circuit contours and flowing signals, a three-hit bug game, a text-only terminal, service selection and a project showcase with direct selectors. Light mode is the default. Theme and background-animation preferences persist locally; reduced-motion and hidden-tab states pause nonessential movement. The animation setting lives in the footer. The existing public section order and routes remain intact. The private admin retains its separate, utilitarian design.

The client-facing edition adds services for businesses and startups, reviewed GitHub projects, a delivery process, FAQs and project-brief inquiries. Import the reviewed content once with `flask --app run.py import-client-portfolio`; subsequent content edits remain available in the CMS. See [the GitHub review](docs/github-review.md) for source links, project status and import behavior. Client-specific styles live in `app/static/css/client-portfolio.css`.

The playful edition uses shorter copy, a keyboard-friendly bug game and terminal, a service picker, a filtered project showcase and expandable technical details. Public pages use one consolidated stylesheet, `app/static/css/workbench.css`, and interactions live in `app/static/js/playground.js`. Older public design stylesheets remain in the repository but are no longer loaded. Existing databases can receive the new profile copy once with `flask --app run.py refresh-portfolio-voice`; later CMS edits are preserved. The terminal is a local command toy, with no code execution or external requests.

The featured showcase automatically advances every 6.5 seconds while visible, with a slide and pop-in entrance and small navigation dots and faded neighboring cards. It loops back to the first project and supports manual selection, swipe and keyboard navigation. Autoplay pauses for hover, keyboard focus, touch gestures, expanded project details, hidden tabs, offscreen slides, reduced motion and the global motion setting. Single-project filters do not autoplay.

The **RAVI.EXE v2** edition follows the owner-supplied PRD dated 16 December 2026. It adds approved current role/experience data, the PrintEze founder case and truthful resume/certificate fallbacks. Preview local content changes with `flask --app run.py upgrade-portfolio-v2`; `--apply` first backs up SQLite and configured media privately. Owner-edited fields and custom feature order are preserved. No update runs at startup and no production database is modified by this command. See [the v2 handoff](docs/portfolio-v2-handoff.md) for exact files, validation, pending facts and rollback.

## What is included

- Public home, work, case-study, about, contact, résumé, sitemap, robots, and error routes
- Featured/published project states, human-readable slugs, technology relationships, gallery media, and previous/next navigation
- Password-hashed admin authentication and protected dashboard
- Project CRUD, publish/unpublish, featured ordering, profile/settings editing, messages, and résumé management
- CSRF protection, contact throttling, honeypot spam defense, secure sessions, upload verification, security headers, and escaped output
- SQLite for local development and PostgreSQL support through `DATABASE_URL`
- Keyboard-friendly navigation, visible focus, responsive layouts, and `prefers-reduced-motion`

## Local setup

Python 3.11+ is recommended.

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and replace `SECRET_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. The first development start seeds representative project content and creates an administrator when all three `ADMIN_*` variables are present.

```powershell
flask --app run.py run --debug
```

Open `http://127.0.0.1:5000`. The admin login is at `http://127.0.0.1:5000/admin/login`.

If you prefer not to keep an administrator password in `.env`, omit the `ADMIN_*` values and run:

```powershell
flask --app run.py create-admin
```

## Database and production

The app creates tables automatically for a clean development database. Migrations are already included; do not run `db init` again. For deployed environments with an established migration history, set `AUTO_SEED=0` and run:

```powershell
flask --app run.py db upgrade
flask --app run.py seed-skills
```

Set `DATABASE_URL` to a PostgreSQL connection string in production, set `SESSION_COOKIE_SECURE=1` and `AUTO_SEED=0`, serve behind HTTPS, and run `flask --app run.py db upgrade`. For persistent project and certificate images on Render, configure all three Cloudinary variables:

```text
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

When those variables are absent, validated images continue to use `instance/uploads` for local development. Run the web service with:

```text
gunicorn run:app
```

## Tests

```powershell
pytest -q
```

The v2 interaction checks also run without browser dependencies:

```powershell
node --test tests/playground-v2-unit.cjs
```

## Content notes

### Skills editor

Use **Admin → Skills** to add/edit skills, choose a local logo or fallback,
change accent colors, hide/show rows, and save display order. Deleting a skill
requires a separate confirmation page and never changes project technology tags.
The ten initial skills are seeded once; subsequent restarts or `seed-skills` runs
preserve admin edits, hidden states, and deletions.

For an older development database created with `AUTO_SEED=1`, the next start adds
the new skills table and seeds it without replacing existing content. Back up the
database before any schema update. Do not run a fresh initial migration against
an existing unstamped database; first reconcile its schema and migration baseline.

Skill logos are local SVGs from Devicon and Simple Icons; attribution and licenses
are in `app/static/images/skills/NOTICE.md`. New arbitrary skills can use initials
or an emoji fallback without uploading executable SVG content.

Seeded copy and social URLs are representative. Replace them from **Admin → Profile & settings**. Upload the production résumé from **Admin → Résumé** and update each project with real links, outcomes, and screenshots before launch.

The generated abstract project cover is located at `app/static/images/signal-architecture.webp` and was created specifically for this portfolio.
