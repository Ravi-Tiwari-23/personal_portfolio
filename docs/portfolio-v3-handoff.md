# Portfolio V3 handoff

The V3 review lives on `feature/portfolio-v3-client-acquisition`. The website offer defaults to off. The isolated preview enables it for review. No deployment or production data migration is part of this change.

## Conversion path

Desktop and mobile navigation link to **Build a website**. The hero keeps **Explore my work** and adds **I need a website**. The full website offer sits immediately after the existing hero. Its six links, proof projects and dedicated landing page all work without JavaScript. Case studies still pass the published project slug to contact. The web service in the older selector leads to the same flow.

The contact page has separate views for general messages and website inquiries, backed by the existing route and inbox. The server validates project type, timeline and optional HTTP(S) URL, keeps the existing CSRF, rate limit and honeypot, and suppresses repeated submissions. PostgreSQL serializes identical submissions during the existing duplicate window. Website requests appear as **Website project** in the admin inbox. The detail view shows the structured fields privately. General messages retain their existing subject and read/unread state.

The production offer is gated by `WEBSITE_OFFER_ENABLED=1`. Before that flag is enabled, approve the service catalogue, the appropriate Vercel plan for the intended use, budget copy, availability wording, contact handling and retention. The form uses optional free-text budget with “Need an estimate” guidance pending approval of ranges. It collects no phone number, attachments or analytics data. Follow-up statuses, filters, internal notes, notifications, analytics and new credentials are deferred. Existing public résumé handling stays in place.

## Source changes

| Files | Purpose |
| --- | --- |
| `config.py`, `.env.example`, `app/__init__.py` | Feature gate and template context |
| `app/website_services.py` | Service catalogue, accepted intake values and relevant published project references |
| `app/main/routes.py`, `app/main/forms.py`, `app/templates/contact.html` | Landing page, sitemap entry, prefill, structured fields and validation |
| `_website_offer.html`, `_website_services.html`, `web_development.html` | New feature panel, service cards, proof and landing page metadata/structured data |
| `index.html`, `base.html`, `_playground_hero.html`, `_client_sections.html`, `projects/detail.html` | Navigation and CTAs, existing selector compatibility, project status and technology labels |
| `app/static/css/workbench.css`, `app/static/js/playground.js` | Responsive feature panel, restrained entrance and preview motion, smaller pointer response |
| `app/models.py`, `migrations/versions/3f568eb4ce21_add_website_inquiries.py` | Five nullable fields on the existing contact-message table |
| `app/admin/routes.py`, admin inbox/detail templates, `app/static/css/admin.css` | Website inquiry badge and private structured details |
| `tests/test_website_inquiry.py` | Activation gate, metadata, prefill, validation, duplicate handling and authorization |

## Migration and rollback

Vercel Git-triggered deployments are disabled for both the review branch and `main` in `vercel.json`. Merging this PR leaves the current live deployment serving traffic. Keep the `main` guard in place until a separately approved release. Manual deployments and production promotions are outside this Git guard and must also wait for the schema check.

The nullable fields preserve existing records. The existing message body stores requirements, avoiding a second copy. The schema migration must run before deploying this code, even with the commercial flag off, because ORM reads use the new columns. Rehearse on a private staging database, back up Neon privately, and obtain approval before touching production. Apply revision `3f568eb4ce21` with `python -m flask --app run:app db upgrade` using the verified target and `AUTO_SEED=0`. Never run an automatic seed or reset.

Before separately approving deployment or re-enabling automatic deployments on `main`, check `flask db current` against the intended database and confirm revision `3f568eb4ce21` and all five nullable columns are present. Keep the commercial flag off until the offer itself is approved. If the schema check fails, leave the deployment guard and the current live version in place.

To stop new website inquiries without losing fields, turn the feature flag off and redeploy an approved version while retaining the additive schema. If reverting code, verify the old code against the additive table first. The migration offers `db downgrade c91a7f4d2b63` for staging rehearsal. It retains the message rows and read flags but drops the five V3 fields. Do not downgrade after collecting real inquiries without exporting those fields and approving the loss.

The isolated PostgreSQL rehearsal migrated a preexisting read message, submitted the same website inquiry twice, retained one structured record, downgraded while retaining both base messages, and upgraded again. Raw output is under `output/portfolio-v3/postgres.txt`.

## Search and measurement

Once the offer is approved and enabled, add the HTTPS URL-prefix property for the portfolio in Search Console, use an owner-approved verification method, then submit `https://ravi.printeze.in/sitemap.xml` and inspect the service landing URL. No DNS or search-console change is required for the local preview.

Review a privacy-conscious analytics provider and Vercel plan first. If approved, use event names such as website_service_clicked, website_inquiry_started, website_inquiry_saved and case_study_opened. Measure a baseline before choosing targets. Send no form values, contact details, free text, or raw visitor identifiers.

Project status and technology labels are drawn from existing records. The example browser frame and abstract covers are labeled illustrations. Genuine screenshots, credentials and public résumé assets still require approval. The site’s original background, theme switch, developer lab, carousel, selectors and URLs remain in place.

## Verification evidence

- Baseline: 74 Flask tests passed. Final: 78 Flask and eight JavaScript tests passed.
- Chromium: 42 page/theme/viewport checks covered Home, Services, and Website Inquiry in both themes at 320, 375, 390, 768, 1024, 1440, and 1920 CSS pixels. No horizontal overflow or unhandled JavaScript errors in that matrix. Five additional checks covered mobile menu, category prefill, a CSRF-protected test submission, reduced motion, and disabled-JavaScript navigation/prefill. Manual assistive-technology and browser-level 200% zoom checks were not completed.
- Desktop and mobile captures, raw matrix, migration output and Lighthouse results are in ignored `output/portfolio-v3/`. The isolated, sample-data preview is at `http://127.0.0.1:5023/`.
- Lighthouse mobile lab, one sequential run per version against localhost, using the same seed/import workflow. The results do not isolate the impact of specific changes or predict production conditions.

| Metric | Git baseline | V3 preview |
| --- | ---: | ---: |
| Performance | 78 | 93 |
| Accessibility | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 2.85 s | 2.41 s |
| CLS | 0 | 0 |
| Total blocking time | 661 ms | 217 ms |

Field INP, production inquiry submissions, live mail or analytics, published search indexing, and production deployment behavior were outside this isolated verification. Preview approval is separate from public launch approval.
