# QA changelog

Changes are local and uncommitted.

- `config.py`, `app/__init__.py`, `app/main/routes.py`, `app/templates/base.html`: use the preferred public origin for canonical and Open Graph metadata, robots and sitemap in Vercel production. A configuration override is supported.
- `app/auth/routes.py`: compare usernames and email addresses by normalized equality.
- `app/__init__.py`: send noindex and no-store for admin and authentication responses. Serve a standalone error response during database failure.
- `app/templates/errors/unavailable.html`: add the database-independent failure page.
- `tests/test_production_audit.py`: add targeted coverage for canonical metadata, exact login, dashboard routes, logout, redirects, headers and database failure.
- `docs/qa/`: record the audit, defects, testing evidence and deployment checklist. Screenshots and raw tools output live in ignored `output/master-qa/`.

- `requirements.txt`, `pyproject.toml`: update the three flagged dependencies and restrict default pytest collection to portfolio tests so local audit tools are excluded.
- `app/__init__.py`: skip the portfolio project lookup on pages that do not use it.
- `app/templates/_playground_hero.html`: add an appropriate role for the named marquee group.
