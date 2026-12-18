"""Build the public stack from CMS skills and technologies used in published work."""

from dataclasses import dataclass
import re

from sqlalchemy import select

from .extensions import db
from .models import Project, Technology


GROUPS = (
    ("backend", "Backend & APIs", "Server-side code, APIs and integrations.", "</>"),
    ("frontend", "Frontend", "Interfaces, components and responsive layouts.", "▤"),
    ("data", "Databases & data", "Storage, analytics and mapping.", "▱"),
    ("cloud", "Cloud & deployment", "Hosting, media delivery and infrastructure.", "↗"),
    ("automation", "Document automation", "PDF workflows, OCR and report generation.", "≋"),
    ("testing", "Testing & tooling", "Checks, migrations and development tools.", "✓"),
    ("other", "More tools", "Other tools in my toolkit.", "＋"),
)

CATEGORIES = {
    "backend": ("backend", "languages", "programming", "api", "apis", "integrations"),
    "frontend": ("frontend", "ui", "web design"),
    "data": ("database", "databases", "data", "data analysis", "data visualization", "geospatial"),
    "cloud": ("cloud", "deployment", "hosting", "infrastructure", "media", "devops"),
    "automation": ("document processing", "document automation", "ocr"),
    "testing": ("testing", "developer tools", "tooling", "version control"),
}

NAME_GROUPS = {
    "frontend": {"javascript", "typescript", "html", "css", "react", "nextjs", "tailwindcss", "jinja"},
    "data": {"sql", "postgresql", "sqlite", "sqlalchemy", "neon"},
}

ALIASES = {"html5": "html", "css3": "css", "postgres": "postgresql", "drf": "djangorestframework", "jinja2": "jinja"}

# These tools power this portfolio. Flask, Jinja, SQLAlchemy and Alembic are
# in the application, and the repository documents Neon and Vercel hosting.
PORTFOLIO_TOOLS = (
    ("Flask", "Backend"), ("Jinja", "Frontend"), ("SQLAlchemy", "Database"),
    ("Alembic", "Tooling"), ("Neon", "Database"), ("Vercel", "Deployment"),
)


@dataclass
class StackTool:
    name: str
    description: str = ""
    icon_filename: str | None = None
    project_title: str | None = None
    project_slug: str | None = None
    on_this_site: bool = False


def tool_key(name):
    key = re.sub(r"[^\w+#]", "", name.casefold())
    return ALIASES.get(key, key)


def tool_group(key, category):
    exact = next((group for group, names in NAME_GROUPS.items() if key in names), None)
    if exact:
        return exact
    labels = {label.strip() for label in re.split(r"[/&,]", category.casefold())}
    return next((group for group, names in CATEGORIES.items() if labels.intersection(names)), "other")


def portfolio_stack(skills):
    """Prefer CMS copy and respect hidden skills, even if a project uses the tool."""
    active = {tool_key(skill.name) for skill in skills if skill.is_active}
    hidden = {tool_key(skill.name) for skill in skills if not skill.is_active} - active
    tools = {}
    grouped = {group: [] for group, *_ in GROUPS}

    def add(name, category, **details):
        key = tool_key(name)
        if key in hidden:
            return None
        if key not in tools:
            tools[key] = StackTool(name, **details)
            grouped[tool_group(key, category)].append(tools[key])
        return tools[key]

    for skill in skills:
        if skill.is_active:
            add(skill.name, skill.category, description=skill.description, icon_filename=skill.icon_filename)

    projects = db.session.execute(
        select(Technology.name, Technology.category, Project.title, Project.slug)
        .join(Technology.projects)
        .where(Project.published.is_(True))
        .order_by(Project.featured.desc(), Project.display_order, Project.id, Technology.name)
    )
    for name, category, title, slug in projects:
        tool = add(name, category)
        if tool and not tool.project_slug:
            tool.project_title = title
            tool.project_slug = slug

    for name, category in PORTFOLIO_TOOLS:
        tool = add(name, category)
        if tool:
            tool.on_this_site = True

    return [(key, title, description, mark, grouped[key])
            for key, title, description, mark in GROUPS if grouped[key]]
