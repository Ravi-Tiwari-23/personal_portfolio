from datetime import UTC, datetime, timedelta
from hashlib import sha256
from pathlib import Path

from flask import Response, abort, current_app, flash, redirect, render_template, request, send_from_directory, url_for
from sqlalchemy import text
from sqlalchemy.orm import selectinload
from werkzeug.utils import escape, safe_join

from app.extensions import db, limiter
from app import public_url
from app.media_storage import BUNDLED_RESUME, public_resume_source
from app.models import Certificate, ContactMessage, Experience, Project, SiteSetting, Technology, Skill
from app.portfolio_content import SERVICES
from app.portfolio_stack import portfolio_stack
from app.website_services import PROJECT_ALIASES, PROJECT_TYPES, PROOF_PROJECTS, V5_SERVICES, WEBSITE_SERVICES
from config import BASE_DIR

from . import bp
from .forms import ContactForm, WebsiteInquiryForm


@bp.get("/")
def index():
    projects = (Project.query.filter_by(published=True, featured=True)
                .options(selectinload(Project.technologies), selectinload(Project.images))
                .order_by(Project.display_order, Project.created_at.desc(), Project.id).all())
    skills = Skill.query.order_by(Skill.display_order, Skill.id).all()
    certificates = Certificate.query.filter_by(is_active=True).order_by(Certificate.display_order, Certificate.issued_date.desc(), Certificate.id).all()
    stack = portfolio_stack(skills)
    return render_template("index.html", projects=projects, skills=[skill for skill in skills if skill.is_active],
                           stack=stack, stack_count=sum(len(entries) for *_, entries in stack),
                           project_categories=sorted({project.category for project in projects}),
                           certificates=certificates, v5_services=V5_SERVICES)


def website_proof():
    slugs = [slug for slug, _ in PROOF_PROJECTS]
    projects = Project.query.filter(Project.published.is_(True), Project.slug.in_(slugs)).all()
    found = {project.slug: project for project in projects}
    return [(found[slug], contribution) for slug, contribution in PROOF_PROJECTS if slug in found]


@bp.get("/services/web-development")
def web_development():
    if not current_app.config["WEBSITE_OFFER_ENABLED"]:
        abort(404)
    return render_template("web_development.html", website_services=WEBSITE_SERVICES, website_proof=website_proof())


@bp.get("/about")
def about():
    experiences = Experience.query.order_by(Experience.display_order, Experience.id).all()
    technologies = Technology.query.filter(Technology.projects.any(Project.published.is_(True))).order_by(Technology.category, Technology.name).all()
    grouped = {}
    for technology in technologies:
        grouped.setdefault(technology.category, []).append(technology)
    return render_template("about.html", experiences=experiences, technology_groups=grouped)


@bp.route("/contact", methods=["GET", "POST"])
@limiter.limit("5 per hour", methods=["POST"])
def contact():
    service_key = request.args.get("service", "")
    inquiry_mode = request.args.get("inquiry")
    website_mode = current_app.config["WEBSITE_OFFER_ENABLED"] and inquiry_mode != "general" and (
        inquiry_mode == "website" or service_key in PROJECT_TYPES or service_key in PROJECT_ALIASES
    )
    form = WebsiteInquiryForm() if website_mode else ContactForm()
    project_slug = request.args.get("project", "")
    inquiry_project = Project.query.filter_by(slug=project_slug, published=True).first() if project_slug else None
    service = next((item for item in SERVICES if item["id"] == service_key), None)
    subject = f"A project like {inquiry_project.title}" if inquiry_project else (
        service["subject"] if service else "I need a website or web application."
    )
    if request.method == "GET":
        if website_mode:
            form.project_type.data = PROJECT_ALIASES.get(service_key, service_key if service_key in PROJECT_TYPES else "")
        elif service or inquiry_project:
            form.subject.data = subject
        elif service_key in PROJECT_TYPES:
            form.subject.data = f"I’d like to discuss {PROJECT_TYPES[service_key].lower()}."
    if form.validate_on_submit():
        if form.website.data:
            return redirect(url_for("main.contact"))
        email = form.email.data.strip().lower()
        message = form.message.data.strip()
        project_type = form.project_type.data if website_mode else None
        if db.engine.dialect.name == "postgresql":
            # Serialize identical submissions across Vercel instances for the duplicate check.
            fingerprint = sha256(f"{email}\0{project_type}\0{message}".encode()).digest()
            db.session.execute(text("SELECT pg_advisory_xact_lock(:key)"),
                               {"key": int.from_bytes(fingerprint[:8], "big", signed=True)})
        cutoff = datetime.now(UTC).replace(tzinfo=None) - timedelta(minutes=2)
        duplicate = ContactMessage.query.filter(
            ContactMessage.email == email,
            ContactMessage.message == message,
            ContactMessage.project_type == project_type,
            ContactMessage.created_at >= cutoff,
        ).first()
        if duplicate:
            flash("That message was already received.", "info")
        else:
            details = {name: (form[name].data or "").strip() or None for name in
                       ("business", "existing_url", "budget", "timeline")} if website_mode else {}
            db.session.add(ContactMessage(name=form.name.data.strip(), email=email, message=message,
                                          subject=subject[:200] if website_mode else form.subject.data.strip(),
                                          project_type=project_type, **details))
            db.session.commit()
            flash("Message shipped. No bugs attached."
                  if website_mode else "Thanks — your message is in. I’ll get back to you soon.", "success")
        return redirect(url_for("main.contact", inquiry="website") if website_mode else url_for("main.contact"))
    fields = [form.name, form.email]
    if website_mode:
        fields.extend([form.project_type, form.business, form.existing_url, form.budget, form.timeline])
    else:
        fields.append(form.subject)
    fields.append(form.message)
    return render_template("contact.html", form=form, fields=fields, website_mode=website_mode,
                           inquiry_project=inquiry_project)


@bp.get("/resume")
def resume():
    source = public_resume_source(SiteSetting.get("resume_path"))
    bundled = isinstance(source, Path) and source.parent == Path(current_app.static_folder) / "resume"
    return render_template("resume.html", resume_source=source, bundled_resume=bundled)


def serve_resume(attachment):
    source = public_resume_source(SiteSetting.get("resume_path"))
    if isinstance(source, str):
        return redirect(source)
    if source is None:
        if not attachment:
            abort(404)
        flash("Résumé available on request. Please get in touch for the current version.", "info")
        return redirect(url_for("main.contact"))
    return send_from_directory(
        source.parent, source.name, as_attachment=attachment,
        download_name=BUNDLED_RESUME if source.name == BUNDLED_RESUME else "Ravi_Kumar_Tiwari_Resume.pdf",
        mimetype="application/pdf",
    )


@bp.get("/resume/pdf")
def resume_pdf():
    return serve_resume(attachment=False)


@bp.get("/resume/download")
@limiter.limit("30 per hour")
def resume_download():
    return serve_resume(attachment=True)


@bp.get("/media/<path:filename>")
def media(filename):
    path = safe_join(str(current_app.config["UPLOAD_FOLDER"]), filename)
    if path is None:
        return ("Not found", 404)
    if current_app.config["REQUIRE_PERSISTENT_STORAGE"] and not Path(path).is_file():
        return send_from_directory(BASE_DIR / "instance" / "uploads", filename, max_age=86400)
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename, max_age=86400)


@bp.get("/robots.txt")
def robots():
    body = f"User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: {public_url('main.sitemap')}\n"
    return Response(body, mimetype="text/plain")


@bp.get("/sitemap.xml")
def sitemap():
    pages = [public_url(endpoint) for endpoint in ("main.index", "projects.index", "main.about", "main.resume", "main.contact")]
    if current_app.config["WEBSITE_OFFER_ENABLED"]:
        pages.append(public_url("main.web_development"))
    pages.extend(public_url("projects.detail", slug=p.slug) for p in Project.query.filter_by(published=True).all())
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{escape(page)}</loc></url>" for page in pages) + "</urlset>"
    return Response(xml, mimetype="application/xml")
