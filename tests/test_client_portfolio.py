from app.extensions import db
from app.models import ContactMessage, Project, SiteSetting, Skill
from app.portfolio_content import IMPORT_MARKER, PROJECT_NOTES, REVIEWED_PROJECTS, import_client_portfolio


def test_voice_refresh_keeps_projects_and_preserves_later_profile_edits(app):
    from app.portfolio_content import CLIENT_PROFILE, refresh_portfolio_voice
    with app.app_context():
        assert refresh_portfolio_voice() == len(CLIENT_PROFILE)
        assert Project.query.count() == 2
        SiteSetting.set("hero_statement", "My own edited introduction")
        db.session.commit()
        assert refresh_portfolio_voice() == 0
        assert SiteSetting.get("hero_statement") == "My own edited introduction"


def test_review_import_preserves_drafts_and_subsequent_cms_edits(app):
    with app.app_context():
        db.session.add(ContactMessage(name="Visitor", email="visitor@example.com", subject="Keep", message="Existing inquiry"))
        db.session.commit()
        assert import_client_portfolio() == 8
        assert Project.query.count() == 10
        assert Project.query.filter_by(slug="private-draft").one().published is False
        assert Project.query.filter_by(slug="published-work").one().featured is True
        assert ContactMessage.query.one().subject == "Keep"
        project = Project.query.filter_by(slug="bookloom").one()
        project.title = "My edited title"
        project.published = False
        Skill.query.filter_by(slug="react").one().is_active = False
        db.session.delete(Project.query.filter_by(slug="connectra").one())
        db.session.commit()
        assert import_client_portfolio() == 0
        assert project.title == "My edited title"
        assert not project.published
        assert not Skill.query.filter_by(slug="react").one().is_active
        assert Project.query.filter_by(slug="connectra").first() is None
        assert db.session.get(SiteSetting, IMPORT_MARKER)


def test_import_updates_existing_genvilla_without_replacing_media(app):
    with app.app_context():
        project = Project(title="Old title", slug="genvilla-in", short_description="Old copy", description="Old", category="Python", year="2026", thumbnail="retained.png", published=True)
        db.session.add(project)
        db.session.commit()
        project_id = project.id
        import_client_portfolio()
        project = db.session.get(Project, project_id)
        assert project.title == "GenVilla / Your Home"
        assert project.thumbnail == "retained.png"
        assert project.safe_live_url == "https://your-home-flame.vercel.app"
        assert "Next.js" in [tech.name for tech in project.technologies]


def test_reviewed_case_studies_have_honest_links_and_scope(app, client):
    with app.app_context():
        import_client_portfolio()
    home = client.get("/").text
    assert 'id="services"' in home
    assert 'id="process"' in home
    for project in REVIEWED_PROJECTS:
        response = client.get("/projects/" + project["slug"])
        assert response.status_code == 200
        assert PROJECT_NOTES[project["slug"]]["status"] in response.text.replace("&amp;", "&")
        if not project["github_url"]:
            assert 'class="project-action project-action-primary"' not in response.text
    campus = client.get("/projects/campustrack").text
    assert "Educational local demonstration" in campus
    assert 'href="https://zaratech-blog.vercel.app' not in client.get("/projects/zaratech-insights").text


def test_inquiry_context_only_uses_published_projects_and_known_services(app, client):
    markup = client.get("/contact?service=backend-apis").text
    assert 'value="I need a backend or API integration"' in markup
    assert 'value="A project like Published Work"' in client.get("/contact?project=published-work").text
    assert 'value="A project like Private Draft"' not in client.get("/contact?project=private-draft").text
    assert 'value="arbitrary-input"' not in client.get("/contact?service=arbitrary-input").text
    response = client.post("/contact?service=backend-apis", data={"name": "Client", "email": "client@example.com", "subject": "My actual brief", "message": "I want to discuss a business application.", "website": ""}, follow_redirects=True)
    assert response.status_code == 200
    with app.app_context():
        assert ContactMessage.query.one().subject == "My actual brief"
