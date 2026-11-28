# Portfolio GitHub review — 29 November 2026

The client-facing edition targets businesses and startups. This is a curated,
reviewed snapshot; the website does not call GitHub when someone loads a page.

## Evidence

| Project | Source reviewed | Presentation |
| --- | --- | --- |
| Bookloom | [README](https://github.com/Ravi-Tiwari-23/Book-formatter#readme), `pyproject.toml`, repository tree | Public source; local document-production application |
| CampusTrack | [README](https://github.com/Ravi-Tiwari-23/campustrack-student-management#readme), `docs/ARCHITECTURE.md`, repository tree | Public source; local educational demo, without authentication or authorization |
| GenVilla / Your Home | [estate_v2](https://github.com/Ravi-Tiwari-23/estate_v2), `package.json`, profile overview | Public source and [live demonstration](https://your-home-flame.vercel.app), HTTP 200 during review |
| ZaraTech Insights | [current README](https://github.com/Ravi-Tiwari-23/ZaraTech-blog_page#readme), repository tree | Current Django/MongoDB/Cloudinary/Resend stack; source link only |
| Printeze | [profile product overview](https://github.com/Ravi-Tiwari-23/Ravi-Tiwari-23#readme) | Product overview; repository not publicly listed |
| Connectra | Same public profile overview | In development; repository not publicly listed |
| Falcon Eye | Same public profile overview | Product overview; repository not publicly listed |
| Printezy.shop | Same public profile overview | In development; repository not publicly listed |

The GitHub REST repository listing was read live, including the recently added
CampusTrack repository. The live profile README was also reviewed. Its older
Zara It description differs from the current ZaraTech README; the portfolio uses
the current repository description. The ZaraTech deployment URL documented in
that README was unavailable during review, so it is not advertised as a live demo.

Education, the GenVilla internship and AWS Academy Cloud Foundations are
self-reported background from the public GitHub profile. Internship dates were
not supplied, so no dates were invented. No customer counts, revenue, time saved,
uptime, testimonials or production-readiness metrics were inferred.

The project covers are CSS workflow illustrations, labeled accordingly. They are
not representations of inspected application screens. Existing uploaded imagery
is retained.

## Updating the CMS

Run from the project root after the database has been initialized:

```powershell
.\.venv\Scripts\python.exe -m flask --app run.py import-client-portfolio
```

This imports the eight reviewed projects, updates the public profile copy and
adds demonstrated technologies. The existing GenVilla entry is updated in place;
older sample projects are retained and removed from the featured home selection.
Unrelated projects, drafts, messages, administrator accounts, uploaded images and
certificates are preserved.

For a local SQLite database, the command first makes a timestamped backup in
`instance/`. The import runs once per review marker; rerunning it preserves later
CMS edits, visibility changes and deleted reviewed entries. To change content
after import, use the existing administration screens. A future GitHub review
should be prepared as a new reviewed edition rather than resetting this marker.

Client services, process steps, FAQs, project statuses and source notes are in
`app/portfolio_content.py`. Project descriptions, ordering, visibility, links and
technologies are stored in the normal CMS tables. No schema migration is needed.
