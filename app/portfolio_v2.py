"""Approved PRD facts, dated 16 December 2026, and an explicit safe update.

This module never writes on import/startup. Existing owner edits are conflicts,
not permission to replace content. The old review/import markers stay intact.
"""
from copy import deepcopy
from datetime import UTC, datetime
from pathlib import Path
import shutil
import sqlite3

from flask import current_app

from .extensions import db
from .models import Experience, Project, SiteSetting, Technology
from .portfolio_content import CLIENT_PROFILE, REVIEWED_PROJECTS

V2_MARKER = "ravi_exe_prd_2026_12_16_v2_1"
PROFILE = {
    "site_title": "Ravi Kumar Tiwari | Software Developer",
    "professional_title": "Software Developer",
    "location": "Bengaluru, Karnataka, India",
    "linkedin": "https://www.linkedin.com/in/ravi-tiwari-a49259359",
    "hero_statement": "I’m Ravi, a software developer in Bengaluru. I build full-stack apps, backend APIs and cloud-connected products—currently at Avgova Solutions and the founder behind PrintEze.",
    "seo_description": "Ravi Kumar Tiwari is a software developer in Bengaluru, working at Avgova Solutions and building PrintEze. Explore full-stack applications, backend APIs and cloud deployment work.",
    "about": "I’m Ravi Kumar Tiwari, a software developer based in Bengaluru and a B.Tech Computer Science and Engineering student at SRM University Delhi-NCR, Sonipat, graduating in 2027. I work at Avgova Solutions and founded PrintEze. My work spans Python and Django backends, React and Next.js interfaces, REST APIs, databases, authentication, document automation and AWS-hosted deployments. I previously contributed to the GenVilla real-estate platform.",
    "current_focus": "Working in a full-time software development role, applying application development and debugging skills in a professional engineering environment. Outside that, I keep building practical products and improving how I test and deploy them.",
    "availability": "Let’s talk",
    "profile_status": "Software Developer at Avgova Solutions · B.Tech CSE ’27",
    "positioning": "Full-stack engineering · Backend APIs · Cloud deployment",
    "qualification": "AWS Academy Graduate — Cloud Foundations",
    "achievement": "Cosmicathon Hackathon — Top 10 Team · TIET, Patiala · August 2026",
}

BASE_PROFILE = {**CLIENT_PROFILE, "location": "India · Working globally", "linkedin": "https://linkedin.com/in/ravi-tiwari-a49259359"}
BASE_PROJECTS = {item["slug"]: deepcopy(item) for item in REVIEWED_PROJECTS}
PROJECT_UPDATES = {
    "printeze": {
        "title": "PrintEze", "role": "Founder & Software Developer",
        "short_description": "QR-based printing, from a customer’s document to a protected shop queue. No awkward file-sharing dance.",
        "description": "I founded and built PrintEze to connect customers and print shops through one document workflow. Customers scan a shop QR code, submit a file without creating an account, choose print settings and receive a four-digit request code. Shopkeepers manage requests through authenticated, per-shop dashboards.",
        "problem": "Sending a document through personal messaging mixes customer details, files and print instructions. Shops need a clearer way to receive requests and limit access to the right queue.",
        "solution": "A QR-based submission flow connects print settings and a four-digit request code to a protected shop queue. Owner registration and store approval control shop access.",
        "features": "QR-based upload and print setting selection\nFour-digit request codes without a customer account\nOwner registration and store approval\nAuthenticated shopkeeper dashboard and per-shop access control\nFile validation and watermarked previews\nRestricted preview and print access\nDeletion workflow on completion, cancellation or expiry\nOperational reporting and print-job management",
        "architecture": "Python and Django coordinate submissions, authentication, shop access and document handling. PostgreSQL stores application data. AWS EC2, Nginx and Gunicorn support deployment. Document lifecycle paths handle completion, cancellation and expiry; these are not absolute guarantees about external caches or backups.",
        "process": "Founder and software developer responsible for the product workflow, implementation, AWS deployment and maintenance. Tested upload, access-control and deletion paths, and worked through database and availability troubleshooting.",
        "results": "A working customer-to-shop printing workflow. No shop counts, uptime, automatic printing compatibility or customer savings are claimed. The source repository is not publicly listed. The public product page was reachable during the 16 December 2026 review; operational paths were not exercised against customer data.",
        "live_url": "https://printeze.in",
    },
    "genvilla-in": {
        "role": "Backend Developer Intern / Web Contributor",
        "short_description": "Property discovery and finance-oriented interfaces, with clearer ways to search, compare and explore.",
        "description": "During my August–October 2026 GenVilla internship, I contributed to property discovery and backend-connected web features. My work included search and filtering, location information, maps, property comparisons and interfaces for EMI, affordability, true cost, rental ROI and buy-versus-rent tools. This was contribution to a wider platform, not sole ownership.",
        "results": "Contribution to property browsing, responsive interfaces and financial-tool workflows. No financial advice, guaranteed calculation accuracy or quantified customer outcome is claimed.",
    },
    "connectra": {
        "short_description": "Contacts, campaigns and follow-ups in one workspace. Still in development.",
    },
    "zaratech-insights": {
        "short_description": "A Django publishing platform with accounts, editorial controls, comments and saved posts.",
    },
    "personal-portfolio-website": {
        "short_description": "A Flask portfolio with a private CMS, project case studies, an interactive developer lab and a contact inbox.",
        "description": "A server-rendered Flask and Jinja website for presenting my work and maintaining it through a private CMS. It supports project publishing, skills, certificates, profile settings, validated media, a resume workflow and stored inquiries. Vanilla JavaScript enhances the developer lab, navigation and project browsing.",
        "features": "Project case studies and publication controls\nPrivate CMS for projects, skills and certificates\nStored contact inquiries and contextual subjects\nOptional developer lab and filtered gallery\nResponsive light and dark themes\nReduced-motion and ambient pause controls",
        "architecture": "Flask and Jinja render HTML. SQLAlchemy handles relational storage, using SQLite locally and PostgreSQL when configured. CSS and vanilla JavaScript provide the public interface; Flask-Login and Flask-WTF support the private CMS and forms.",
        "process": "Improved in the existing Flask application while retaining published slugs, CMS records, media, project visibility and contact behavior. The v2 edition follows the approved 16 December 2026 PRD.",
        "results": "A maintainable portfolio and publishing workflow. Production configuration, persistence and external links need deployment-specific validation; a local preview is not a hosted release.",
    },
    "zara-ai-desktop-assistant": {
        "short_description": "A Python voice assistant with microphone input, spoken responses and website/search commands.",
        "description": "A desktop voice-command project with a web interface. SpeechRecognition handles microphone input, pyttsx3 supplies spoken responses and Eel connects Python to the interface. It supports website, search and YouTube commands with feedback for unsupported requests; it is not presented as a generative AI system.",
        "architecture": "Python application logic connects SpeechRecognition and pyttsx3 with an Eel-powered web interface.",
    },
}
# Only known, unchanged seed copy is eligible for older records.
BASE_PROJECTS["personal-portfolio-website"] = {
    "short_description": "A responsive personal portfolio interface for presenting projects, skills, and contact details.",
    "description": "A portfolio website created with HTML, CSS, and Bootstrap to organize personal work in a clear, accessible format.",
    "features": "Responsive portfolio layout\nProject presentation\nSkills and contact sections",
    "architecture": "HTML structures the content, CSS defines the visual language, and Bootstrap supports responsive layout behavior.",
    "process": "Designed around clear information hierarchy, responsive composition, and direct access to project and contact information.",
    "results": "A concise web presence for presenting technical projects and skills.",
}
BASE_PROJECTS["zara-ai-desktop-assistant"] = {
    "short_description": "An AI desktop assistant project built with Python and a focused HTML/CSS interface.",
    "description": "ZARA explores practical assistant workflows through a Python-powered application and a clear, lightweight interface.",
    "architecture": "Python handles the application logic while HTML and CSS provide the interface layer.",
}

EXPERIENCES = [
    dict(company="Avgova Solutions", position="Software Developer", start_date="October 2026", end_date="Present", current=True, display_order=1, description="Full-time software development in Bengaluru; application development and debugging in a professional engineering environment.", technologies="Application development, debugging"),
    dict(company="PrintEze", position="Founder & Software Developer", start_date="Venture / project", end_date="", current=False, display_order=2, description="Built a QR-based printing platform with customer submission, protected shopkeeper dashboard workflows, document handling and AWS deployment.", technologies="Python, Django, PostgreSQL, AWS EC2, Nginx, Gunicorn"),
    dict(company="GenVilla.in", position="Backend Developer Intern / Web Contributor", start_date="August 2026", end_date="October 2026", current=False, display_order=3, description="Contributed to property discovery, filtering, location-focused pages, comparison tools, backend-connected features, responsive behavior and troubleshooting.", technologies="Web applications, APIs, responsive interfaces"),
    dict(company="SRM University Delhi-NCR, Sonipat", position="B.Tech, Computer Science and Engineering", start_date="2023", end_date="2027 (expected)", current=True, display_order=4, description="B.Tech Computer Science and Engineering student. Expected graduation in 2027.", technologies="Computer science and software engineering"),
]
LEGACY_EXPERIENCES = {
    "PrintEze": dict(company="Personal Projects", position="Project-based Learning", start_date="2025", end_date="Present", current=True, display_order=1, description="Building practical applications while strengthening software development, data, AI, and web fundamentals.", technologies="Python · Django · Flask · JavaScript"),
    "SRM University Delhi-NCR, Sonipat": dict(company="Undergraduate Studies", position="Computer Science", start_date="2023", end_date="Present", current=True, display_order=2, description="Developing foundations in programming, databases, algorithms, and web systems through study and hands-on practice.", technologies="Python · SQL · Web Development"),
}
V2_ORDER = ["printeze", "bookloom", "campustrack", "genvilla-in", "zaratech-insights", "connectra"]
OLD_ORDER = ["bookloom", "printeze", "campustrack", "genvilla-in", "connectra", "zaratech-insights"]
TECHNOLOGY_UPDATES = {
    "printeze": {
        "before": [name for name, _ in BASE_PROJECTS["printeze"]["technologies"]],
        "after": [("Python", "Languages"), ("Django", "Backend"), ("PostgreSQL", "Database"), ("AWS EC2", "Cloud"), ("Nginx", "Deployment"), ("Gunicorn", "Deployment")],
    },
    "personal-portfolio-website": {
        "before": ["HTML", "CSS", "Bootstrap"],
        "after": [("Python", "Languages"), ("Flask", "Backend"), ("Jinja", "Frontend"), ("SQLAlchemy", "Database"), ("HTML", "Frontend"), ("CSS", "Frontend"), ("JavaScript", "Languages")],
    },
}


def plan_v2_update():
    if db.session.get(SiteSetting, V2_MARKER):
        return {"version": V2_MARKER, "already_applied": True, "changes": [], "conflicts": []}
    changes, conflicts = [], []

    def consider(kind, key, field, old, new, baseline):
        if old == new:
            return
        item = dict(kind=kind, key=key, field=field, before=old, after=new)
        if (kind == "setting" and old is None) or old == baseline:
            changes.append(item)
        else:
            conflicts.append(item)

    for key, value in PROFILE.items():
        item = db.session.get(SiteSetting, key)
        consider("setting", key, "value", item.value if item else None, value, BASE_PROFILE.get(key))
    for slug, fields in PROJECT_UPDATES.items():
        project = Project.query.filter_by(slug=slug).first()
        if not project:  # Deleted projects stay deleted; absent projects are not seeded.
            continue
        for field, value in fields.items():
            baseline = BASE_PROJECTS[slug].get(field)
            # A previously unset, now verified product URL can be populated.
            if slug == "printeze" and field == "live_url":
                baseline = ""
            consider("project", project.id, field, getattr(project, field), value, baseline)

    for slug, content in TECHNOLOGY_UPDATES.items():
        project = Project.query.filter_by(slug=slug).first()
        if project is None:
            continue
        current = sorted(tech.name for tech in project.technologies)
        desired = sorted(name for name, _ in content["after"])
        if current == desired:
            continue
        item = dict(kind="technologies", key=project.id, field="technologies", before=current, after=content["after"])
        (changes if current == sorted(content["before"]) else conflicts).append(item)

    featured = Project.query.filter_by(published=True, featured=True).order_by(Project.display_order, Project.id).all()
    if [p.slug for p in featured] == OLD_ORDER and all(p.display_order == i for i, p in enumerate(featured, 1)):
        for project in featured:
            order = V2_ORDER.index(project.slug) + 1
            if order != project.display_order:
                changes.append(dict(kind="project", key=project.id, field="display_order", before=project.display_order, after=order))
    elif [p.slug for p in featured] != V2_ORDER:
        conflicts.append(dict(kind="featured_order", key="home", field="display_order", before=[p.slug for p in featured], after=V2_ORDER))

    for values in EXPERIENCES:
        if Experience.query.filter_by(company=values["company"], position=values["position"]).first():
            continue
        baseline = LEGACY_EXPERIENCES.get(values["company"])
        row = Experience.query.filter_by(company=baseline["company"], position=baseline["position"]).first() if baseline else None
        if row and all(getattr(row, key) == value for key, value in baseline.items()):
            for field, value in values.items():
                if getattr(row, field) != value:
                    changes.append(dict(kind="experience", key=row.id, field=field, before=getattr(row, field), after=value))
        else:
            changes.append(dict(kind="new_experience", key=values["company"], field="record", before=None, after=values))
    return dict(version=V2_MARKER, already_applied=False, changes=changes, conflicts=conflicts)


def snapshot_local_content():
    """Private backup of SQLite and configured media, never public static data."""
    if db.engine.dialect.name != "sqlite":
        raise ValueError("This local update does not modify production databases. Prepare a separately reviewed production content update.")
    database = db.engine.url.database
    if not database or database == ":memory:":
        return None
    folder = Path(current_app.instance_path) / "backups" / f"ravi-exe-v2-{datetime.now(UTC):%Y%m%d-%H%M%S-%f}"
    folder.mkdir(parents=True)
    with sqlite3.connect(database) as source, sqlite3.connect(folder / "portfolio.sqlite3") as target:
        source.backup(target)
    for label, config_key in [("uploads", "UPLOAD_FOLDER"), ("resume", "RESUME_FOLDER")]:
        source = Path(current_app.config[config_key])
        if source.is_dir():
            shutil.copytree(source, folder / label)
    return folder


def apply_v2_update(plan):
    """Apply only this inspected plan; refuse changed preconditions atomically."""
    if plan != plan_v2_update():
        raise ValueError("Content changed since the preview. Run the dry-run again.")
    if plan["already_applied"]:
        return 0
    try:
        for item in plan["changes"]:
            kind = item["kind"]
            if kind == "setting":
                SiteSetting.set(item["key"], item["after"])
            elif kind == "new_experience":
                db.session.add(Experience(**item["after"]))
            elif kind == "technologies":
                project = db.session.get(Project, item["key"])
                if project is None or sorted(tech.name for tech in project.technologies) != item["before"]:
                    raise ValueError("Project technologies changed after preview. No update was committed.")
                technologies = []
                for name, category in item["after"]:
                    tech = Technology.query.filter(db.func.lower(Technology.name) == name.lower()).first()
                    if tech is None:
                        tech = Technology(name=name, category=category)
                        db.session.add(tech)
                    technologies.append(tech)
                project.technologies = technologies
            else:
                model = Project if kind == "project" else Experience
                row = db.session.get(model, item["key"])
                if row is None or getattr(row, item["field"]) != item["before"]:
                    raise ValueError("A record changed after preview. No update was committed.")
                setattr(row, item["field"], item["after"])
        SiteSetting.set(V2_MARKER, datetime.now(UTC).isoformat())
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return len(plan["changes"])
