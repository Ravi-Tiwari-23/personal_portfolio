from datetime import UTC, datetime, timedelta
from pathlib import Path

from flask import Response, current_app, flash, redirect, render_template, request, send_from_directory, url_for
from sqlalchemy import or_
from werkzeug.utils import safe_join

from app.extensions import db, limiter
from app.media_storage import cloud_resume_url
from app.models import Certificate, ContactMessage, Experience, Project, SiteSetting, Technology, Skill
from config import BASE_DIR

from . import bp
from .forms import ContactForm


@bp.get("/")
def index():
    projects = Project.query.filter_by(published=True, featured=True).order_by(Project.display_order, Project.created_at.desc()).limit(6).all()
    experiences = Experience.query.order_by(Experience.display_order, Experience.id).all()
    skills = Skill.query.filter_by(is_active=True).order_by(Skill.display_order, Skill.id).all()
    certificates = Certificate.query.filter_by(is_active=True).order_by(Certificate.display_order, Certificate.issued_date.desc(), Certificate.id).all()
    return render_template("index.html", projects=projects, experiences=experiences, skills=skills, certificates=certificates)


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
    form = ContactForm()
    inquiry_project = None
    if request.method == "GET":
        from app.portfolio_content import SERVICES
        service = next((item for item in SERVICES if item["id"] == request.args.get("service")), None)
        if service:
            form.subject.data = service["subject"]
        project_slug = request.args.get("project", "")
        if project_slug:
            inquiry_project = Project.query.filter_by(slug=project_slug, published=True).first()
            if inquiry_project:
                form.subject.data = f"A project like {inquiry_project.title}"
    if form.validate_on_submit():
        if form.website.data:
            return redirect(url_for("main.contact"))
        cutoff = datetime.now(UTC).replace(tzinfo=None) - timedelta(minutes=2)
        duplicate = ContactMessage.query.filter(
            ContactMessage.email == form.email.data.strip().lower(),
            ContactMessage.message == form.message.data.strip(),
            ContactMessage.created_at >= cutoff,
        ).first()
        if duplicate:
            flash("That message was already received.", "info")
        else:
            db.session.add(ContactMessage(name=form.name.data.strip(), email=form.email.data.strip().lower(), subject=form.subject.data.strip(), message=form.message.data.strip()))
            db.session.commit()
            flash("Thanks — your message is in. I’ll get back to you soon.", "success")
        return redirect(url_for("main.contact"))
    return render_template("contact.html", form=form, inquiry_project=inquiry_project)


@bp.get("/resume/download")
@limiter.limit("30 per hour")
def resume_download():
    resume_path = SiteSetting.get("resume_path")
    cloud_url = cloud_resume_url(resume_path)
    if cloud_url:
        return redirect(cloud_url)
    resolved = safe_join(str(current_app.config["RESUME_FOLDER"]), resume_path) if resume_path else None
    if not resolved or not Path(resolved).is_file():
        flash("Résumé available on request. Please get in touch for the current version.", "info")
        return redirect(url_for("main.contact"))
    return send_from_directory(current_app.config["RESUME_FOLDER"], resume_path, as_attachment=True, download_name="Ravi_Kumar_Tiwari_Resume.pdf", mimetype="application/pdf")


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
    body = f"User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: {url_for('main.sitemap', _external=True)}\n"
    return Response(body, mimetype="text/plain")


@bp.get("/sitemap.xml")
def sitemap():
    pages = [url_for("main.index", _external=True), url_for("projects.index", _external=True), url_for("main.about", _external=True), url_for("main.contact", _external=True)]
    pages.extend(url_for("projects.detail", slug=p.slug, _external=True) for p in Project.query.filter_by(published=True).all())
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{page}</loc></url>" for page in pages) + "</urlset>"
    return Response(xml, mimetype="application/xml")
