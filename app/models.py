from datetime import UTC, datetime
from pathlib import Path
import re

from flask import current_app

from flask_login import UserMixin

from .extensions import db, login_manager
from .project_urls import safe_project_url


project_technologies = db.Table(
    "project_technologies",
    db.Column("project_id", db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
    db.Column("technology_id", db.Integer, db.ForeignKey("technologies.id", ondelete="CASCADE"), primary_key=True),
)


def utcnow():
    return datetime.now(UTC).replace(tzinfo=None)


class User(UserMixin, db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    last_login = db.Column(db.DateTime)


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


class Project(db.Model):
    __tablename__ = "projects"
    __table_args__ = (
        db.Index("ix_projects_public_order", "published", "display_order"),
        db.Index("ix_projects_featured_public", "published", "featured", "display_order"),
    )
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(160), nullable=False)
    slug = db.Column(db.String(180), unique=True, nullable=False, index=True)
    short_description = db.Column(db.String(360), nullable=False)
    description = db.Column(db.Text, nullable=False, default="")
    category = db.Column(db.String(100), nullable=False, index=True)
    year = db.Column(db.String(12), nullable=False)
    role = db.Column(db.String(160), default="Lead Developer")
    problem = db.Column(db.Text, default="")
    solution = db.Column(db.Text, default="")
    features = db.Column(db.Text, default="")
    architecture = db.Column(db.Text, default="")
    process = db.Column(db.Text, default="")
    results = db.Column(db.Text, default="")
    thumbnail = db.Column(db.String(255))
    github_url = db.Column(db.String(500))
    live_url = db.Column(db.String(500))
    featured = db.Column(db.Boolean, default=False, nullable=False)
    published = db.Column(db.Boolean, default=False, nullable=False)
    display_order = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)
    technologies = db.relationship("Technology", secondary=project_technologies, back_populates="projects")
    images = db.relationship("ProjectImage", backref="project", cascade="all, delete-orphan", order_by="ProjectImage.display_order")

    @property
    def safe_live_url(self):
        return safe_project_url(self.live_url)

    @property
    def safe_github_url(self):
        return safe_project_url(self.github_url)

    @property
    def destination_url(self):
        return self.safe_live_url or self.safe_github_url

    @property
    def feature_list(self):
        return [line.strip(" -") for line in (self.features or "").splitlines() if line.strip()]


class Technology(db.Model):
    __tablename__ = "technologies"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    category = db.Column(db.String(80), default="Tools", nullable=False)
    projects = db.relationship("Project", secondary=project_technologies, back_populates="technologies")


class Skill(db.Model):
    __tablename__ = "skills"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    slug = db.Column(db.String(120), unique=True, nullable=False, index=True)
    category = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(360), nullable=False, default="")
    icon = db.Column(db.String(100), nullable=False, default="")
    icon_type = db.Column(db.String(20), nullable=False, default="builtin")
    accent_color = db.Column(db.String(7), nullable=False, default="#FF7657")
    emoji = db.Column(db.String(32), nullable=False, default="")
    display_order = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)
    __table_args__ = (
        db.Index("ix_skills_active_order", "is_active", "display_order"),
        db.Index("uq_skills_name_lower", db.func.lower(name), unique=True),
    )

    @property
    def safe_accent(self):
        return self.accent_color if re.fullmatch(r"#[0-9a-fA-F]{6}", self.accent_color or "") else "#FF7657"

    @property
    def icon_filename(self):
        from .skill_catalog import SKILL_ICONS
        filename = SKILL_ICONS.get(self.icon) if self.icon_type == "builtin" else None
        if filename and (Path(current_app.static_folder) / "images" / "skills" / filename).is_file():
            return "images/skills/" + filename
        return None

    @property
    def fallback_mark(self):
        return (self.emoji if self.icon_type != "initials" and self.emoji else self.name[:2].upper())


class ProjectImage(db.Model):
    __tablename__ = "project_images"
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    image_path = db.Column(db.String(255), nullable=False)
    alt_text = db.Column(db.String(255), nullable=False, default="Project image")
    display_order = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)


class Certificate(db.Model):
    __tablename__ = "certificates"
    __table_args__ = (
        db.Index("ix_certificates_public_order", "is_active", "display_order", "issued_date"),
    )
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(180), nullable=False)
    issuer = db.Column(db.String(180), nullable=False)
    description = db.Column(db.String(600), nullable=False, default="")
    credential_id = db.Column(db.String(255))
    credential_url = db.Column(db.String(500))
    issued_date = db.Column(db.Date, nullable=False)
    expiry_date = db.Column(db.Date)
    image_url = db.Column(db.String(500))
    image_public_id = db.Column(db.String(255))
    display_order = db.Column(db.Integer, nullable=False, default=0)
    is_featured = db.Column(db.Boolean, nullable=False, default=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    @property
    def safe_credential_url(self):
        return safe_project_url(self.credential_url)


class ContactMessage(db.Model):
    __tablename__ = "contact_messages"
    __table_args__ = (db.Index("ix_contact_messages_read_created", "is_read", "created_at"),)
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), nullable=False, index=True)
    subject = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    project_type = db.Column(db.String(32))
    business = db.Column(db.String(160))
    existing_url = db.Column(db.String(500))
    budget = db.Column(db.String(80))
    timeline = db.Column(db.String(24))
    inquiry_status = db.Column(db.String(24), nullable=False, server_default="new")
    followup_notes = db.Column(db.Text)
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False, index=True)


class Experience(db.Model):
    __tablename__ = "experiences"
    id = db.Column(db.Integer, primary_key=True)
    company = db.Column(db.String(160), nullable=False)
    position = db.Column(db.String(160), nullable=False)
    start_date = db.Column(db.String(30), nullable=False)
    end_date = db.Column(db.String(30))
    description = db.Column(db.Text, default="")
    technologies = db.Column(db.String(500), default="")
    current = db.Column(db.Boolean, default=False, nullable=False)
    display_order = db.Column(db.Integer, default=0, nullable=False)


class SiteSetting(db.Model):
    __tablename__ = "site_settings"
    key = db.Column(db.String(100), primary_key=True)
    value = db.Column(db.Text, default="", nullable=False)

    @classmethod
    def get(cls, key, default=""):
        item = db.session.get(cls, key)
        return item.value if item else default

    @classmethod
    def set(cls, key, value):
        item = db.session.get(cls, key)
        if item:
            item.value = value or ""
        else:
            db.session.add(cls(key=key, value=value or ""))
