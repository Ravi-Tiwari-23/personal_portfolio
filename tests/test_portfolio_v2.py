from pathlib import Path

import pytest

from app.extensions import db
from app.models import Certificate, ContactMessage, Experience, Project, ProjectImage, SiteSetting, Skill, Technology, User
from app.portfolio_content import IMPORT_MARKER, import_client_portfolio, refresh_portfolio_voice
from app.portfolio_v2 import (
    BASE_PROFILE, EXPERIENCES, LEGACY_EXPERIENCES, PROFILE, V2_MARKER,
    apply_v2_update, plan_v2_update, snapshot_local_content,
)


def prepare_baseline():
    import_client_portfolio()
    for key, value in BASE_PROFILE.items():
        SiteSetting.set(key, value)
    for values in LEGACY_EXPERIENCES.values():
        db.session.add(Experience(**values))
    db.session.commit()


def test_v2_dry_run_preserves_rows_and_apply_retains_owner_content(app):
    with app.app_context():
        prepare_baseline()
        # Match the actual baseline six-card selection; unrelated featured work
        # is an ordering conflict and must not be silently demoted.
        project = Project.query.filter_by(slug="printeze").one()
        project.thumbnail = "owner-cover.png"
        project.images.append(ProjectImage(image_path="owner-gallery.png", display_order=7))
        project.description = "Owner edited the explanation"
        SiteSetting.set("about", "Owner biography")
        db.session.add(ContactMessage(name="Keep", email="keep@example.com", subject="Keep inquiry", message="Keep this stored inquiry."))
        db.session.commit()
        ids = {p.slug: p.id for p in Project.query.all()}
        skills = [(s.id, s.is_active, s.display_order) for s in Skill.query.all()]
        admin_count = User.query.count()
        plan = plan_v2_update()
        assert SiteSetting.get("location") == BASE_PROFILE["location"]
        assert project.title == "Printeze"
        assert any(c["key"] == "about" for c in plan["conflicts"])
        assert any(c["field"] == "description" for c in plan["conflicts"])
        assert apply_v2_update(plan) > 0
        assert project.title == "PrintEze"
        assert project.role == "Founder & Software Developer"
        assert 'Python' in [tech.name for tech in project.technologies]
        assert project.description == "Owner edited the explanation"
        assert project.thumbnail == "owner-cover.png"
        assert project.images[0].image_path == "owner-gallery.png"
        assert project.images[0].display_order == 7
        assert SiteSetting.get("about") == "Owner biography"
        assert SiteSetting.get("location") == PROFILE["location"]
        assert {p.slug: p.id for p in Project.query.all()} == ids
        assert [(s.id, s.is_active, s.display_order) for s in Skill.query.all()] == skills
        assert User.query.count() == admin_count
        assert ContactMessage.query.one().subject == "Keep inquiry"
        assert Certificate.query.count() == 0
        assert Project.query.filter_by(slug="private-draft").one().published is False
        assert Experience.query.count() == 4
        assert SiteSetting.get(IMPORT_MARKER) == "1"
        project.title = "My later name"
        db.session.commit()
        assert apply_v2_update(plan_v2_update()) == 0
        assert refresh_portfolio_voice() == 0
        assert import_client_portfolio() == 0
        assert project.title == "My later name"


def test_v2_feature_order_only_changes_exact_baseline_and_does_not_restore_deleted_work(app):
    with app.app_context():
        prepare_baseline()
        Project.query.filter_by(slug="published-work").one().featured = False
        deleted = Project.query.filter_by(slug="falcon-eye").one()
        db.session.delete(deleted)
        db.session.commit()
        apply_v2_update(plan_v2_update())
        featured = Project.query.filter_by(published=True, featured=True).order_by(Project.display_order).all()
        assert [p.slug for p in featured] == ["printeze", "bookloom", "campustrack", "genvilla-in", "zaratech-insights", "connectra"]
        assert Project.query.filter_by(slug="falcon-eye").first() is None


def test_changed_plan_refused_without_partial_writes(app):
    with app.app_context():
        prepare_baseline()
        plan = plan_v2_update()
        SiteSetting.set("location", "My changed location")
        db.session.commit()
        with pytest.raises(ValueError, match="changed since"):
            apply_v2_update(plan)
        assert SiteSetting.get("location") == "My changed location"
        assert not db.session.get(SiteSetting, V2_MARKER)


def test_cli_is_dry_run_by_default(app):
    with app.app_context():
        prepare_baseline()
    result = app.test_cli_runner().invoke(args=["upgrade-portfolio-v2"])
    assert result.exit_code == 0
    assert '"before"' in result.output and '"after"' in result.output
    assert "No content changed" in result.output
    with app.app_context():
        assert not db.session.get(SiteSetting, V2_MARKER)


def test_snapshot_refuses_nonlocal_database(app, monkeypatch):
    with app.app_context():
        monkeypatch.setattr(db.engine.dialect, 'name', 'postgresql')
        with pytest.raises(ValueError, match='does not modify production'):
            snapshot_local_content()


def test_public_v2_is_progressive(app, client):
    with app.app_context():
        prepare_baseline()
        apply_v2_update(plan_v2_update())
    home = client.get("/").text
    for text in ["PrintEze", "Explore my work", 'href="/resume"', "data-motion-toggle", 'aria-hidden="true"', 'class="media-skeleton"']:
        assert text in home
    order = ['class="v5-hero"', 'id="projects"', 'id="services"', 'id="process"', 'id="skills"', 'id="about"', 'id="experience"', 'id="certificates"', 'id="faq"', 'id="contact"']
    assert [home.index(item) for item in order] == sorted(home.index(item) for item in order)
    assert home.count('data-v5-carousel role="region"') == 1
    assert home.count('id="featured-grid"') == 1
    assert 'data-v5-filter=""' in home and 'data-v5-category=' in home
    assert 'data-featured-more aria-controls="featured-grid"' in home
    assert 'data-featured-status' in home
    assert 'id="skills-detail"' in home
    assert 'css/workbench.css' in home and 'css/inner-pages.css' not in home
    assert 'https://fonts.googleapis.com' not in home
    assert 'js/hero-3d.js' not in home
    assert "tel:" not in home and "7.27" not in home and "7.23" not in home
    assert not any(mark in home for mark in "✳✦✧★☆")
    about = client.get("/about").text
    assert 'css/inner-pages.css' in about
    for text in ["October 2026", "August 2026", "2027 (expected)", "Cloud Foundations", "Top 10 Team"]:
        assert text in about


@pytest.mark.parametrize("older_resume", [
    "", "missing.pdf", "older-cms.pdf",
    "https://res.cloudinary.com/demo/raw/upload/v1/ravi-portfolio/resumes/older-cms.pdf",
])
def test_public_resume_uses_v3_over_older_cms_files(app, client, older_resume):
    app.config["CLOUDINARY_CLOUD_NAME"] = "demo"
    (Path(app.config["RESUME_FOLDER"]) / "older-cms.pdf").write_bytes(b"%PDF-1.4 older resume")
    with app.app_context():
        SiteSetting.set("resume_path", older_resume)
        db.session.commit()
    page = client.get("/resume").text
    assert 'href="/resume/download"' in page
    assert 'href="/resume/pdf"' in page
    assert "resume-v3-760.webp" in page
    assert "<loc>http://localhost/resume</loc>" in client.get("/sitemap.xml").text
    download = client.get("/resume/download")
    assert download.mimetype == "application/pdf"
    assert download.headers["Content-Disposition"].startswith("attachment;")
    assert "Ravi_Kumar_Tiwari_Resume_V3.pdf" in download.headers["Content-Disposition"]
    original = (Path(app.static_folder) / "resume" / "Ravi_Kumar_Tiwari_Resume_V3.pdf").read_bytes()
    assert download.data == original
    inline = client.get("/resume/pdf")
    assert inline.headers["Content-Disposition"].startswith("inline;")
    assert inline.data == original


def test_service_references_exclude_drafts_and_contact_errors_are_linked(app, client):
    with app.app_context():
        prepare_baseline()
        Project.query.filter_by(slug="bookloom").one().published = False
        db.session.commit()
    projects = client.get("/").text.split('id="projects"', 1)[1].split('id="services"', 1)[0]
    assert '/projects/bookloom' not in projects
    assert '/projects/printeze' in projects
    response = client.post('/contact?service=automation', data={'name':'', 'email':'bad', 'subject':'My own brief', 'message':'short'})
    assert 'role="alert"' in response.text
    assert 'aria-invalid="true"' in response.text
    assert 'aria-describedby="email-error"' in response.text
    assert 'value="My own brief"' in response.text
    assert 'inquiry-privacy' in response.text


def test_contact_honeypot_duplicates_rate_limit_and_csrf_remain_protected(app, client):
    data = dict(name='Test visitor', email='test@example.com', subject='Test inquiry', message='An isolated, controlled inquiry.', website='')
    address = {'REMOTE_ADDR': '198.51.100.55'}
    client.post('/contact', data={**data, 'website':'spam.example'}, environ_overrides=address)
    with app.app_context():
        assert ContactMessage.query.count() == 0
    client.post('/contact', data=data, environ_overrides=address)
    client.post('/contact', data=data, environ_overrides=address)
    with app.app_context():
        assert ContactMessage.query.count() == 1
    for _ in range(2):
        client.post('/contact', data=data, environ_overrides=address)
    assert client.post('/contact', data=data, environ_overrides=address).status_code == 429
    app.config['WTF_CSRF_ENABLED'] = True
    assert client.post('/contact', data={**data, 'email':'other@example.com'}, environ_overrides={'REMOTE_ADDR':'198.51.100.56'}).status_code == 400
    with app.app_context():
        assert ContactMessage.query.count() == 1


def test_technology_updates_preserve_owner_tags_and_correct_unchanged_portfolio(app):
    with app.app_context():
        prepare_baseline()
        print_project = Project.query.filter_by(slug='printeze').one()
        print_project.technologies.append(Technology(name='Owner tool', category='Tools'))
        portfolio = Project(title='Personal Portfolio Website', slug='personal-portfolio-website', short_description='Owner copy', category='Portfolio', year='2026', published=True)
        db.session.add(portfolio)
        for name in ['HTML', 'CSS', 'Bootstrap']:
            tech = Technology.query.filter_by(name=name).first()
            if tech is None:
                tech = Technology(name=name, category='Frontend')
            portfolio.technologies.append(tech)
        db.session.commit()
        plan = plan_v2_update()
        assert any(item['kind'] == 'technologies' and item['key'] == print_project.id for item in plan['conflicts'])
        apply_v2_update(plan)
        assert 'Owner tool' in [tech.name for tech in print_project.technologies]
        assert {tech.name for tech in portfolio.technologies} == {'Python','Flask','Jinja','SQLAlchemy','HTML','CSS','JavaScript'}
        assert portfolio.short_description == 'Owner copy'
        assert Technology.query.filter_by(name='Bootstrap').first() is not None


def test_about_never_lists_tools_from_private_drafts(app, client):
    with app.app_context():
        project = Project.query.filter_by(slug='private-draft').one()
        project.technologies.append(Technology(name='Private-only tool', category='Tools'))
        db.session.commit()
    assert 'Private-only tool' not in client.get('/about').text


def test_catalogue_filters_work_as_native_get_forms_and_empty_state_is_accurate(client):
    markup = client.get('/projects?category=Web%20Development').text
    assert 'method="get"' in markup and 'name="category"' in markup
    assert 'type="submit"' in markup
    assert 'Published Work' in markup and 'Private Draft' not in markup
    assert 'value="Web Development" data-filter="web development" aria-pressed="true"' in markup
    empty = client.get('/projects?category=not-a-category').text
    assert 'No projects match this category.' in empty
    assert 'View all published projects' in empty
