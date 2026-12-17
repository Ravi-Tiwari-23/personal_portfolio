from sqlalchemy.exc import OperationalError


def test_admin_headers_prevent_indexing_and_caching(client):
    for path in ("/admin", "/admin/login"):
        response = client.get(path)
        assert response.headers["X-Robots-Tag"] == "noindex"
        assert response.headers["Cache-Control"] == "no-store"


def test_configured_origin_is_used_for_metadata_and_sitemap(app, client):
    app.config["CANONICAL_ORIGIN"] = "https://ravi.printeze.in"
    alternate = "https://portfolio-preview.example"
    markup = client.get("/about", base_url=alternate).text
    assert 'rel="canonical" href="https://ravi.printeze.in/about"' in markup
    assert 'property="og:url" content="https://ravi.printeze.in/about"' in markup
    assert "https://ravi.printeze.in/sitemap.xml" in client.get("/robots.txt", base_url=alternate).text
    sitemap = client.get("/sitemap.xml", base_url=alternate).text
    assert "<loc>https://ravi.printeze.in/projects/published-work</loc>" in sitemap
    assert alternate not in sitemap


def test_login_compares_literal_identity(client):
    response = client.post("/admin/login", data={"identity": "rav_", "password": "correct-horse-battery-staple"})
    assert response.status_code == 200
    assert client.get("/admin").status_code == 302
    response = client.post("/admin/login", data={"identity": "RAVI", "password": "correct-horse-battery-staple"})
    assert response.status_code == 302
    assert client.get("/admin").status_code == 200


def test_database_outage_does_not_reenter_database_context(app, client):
    @app.context_processor
    def failed_context():
        raise OperationalError("offline test", {}, RuntimeError("private diagnostic"))

    response = client.get("/")
    assert response.status_code == 503
    assert "Please try again in a moment." in response.text
    assert "private diagnostic" not in response.text
    assert response.headers["Cache-Control"] == "no-store"


def test_admin_pages_and_logout_session(client, auth):
    auth.login()
    for path in (
        "/admin", "/admin/projects", "/admin/projects/new",
        "/admin/skills", "/admin/skills/new", "/admin/certificates",
        "/admin/certificates/new", "/admin/messages", "/admin/settings", "/admin/resume",
    ):
        assert client.get(path).status_code == 200, path
    assert auth.logout().status_code == 200
    assert client.get("/admin/settings").status_code == 302


def test_login_ignores_unrelated_redirect_origin(client):
    response = client.post("/admin/login?next=https://example.com/", data={
        "identity": "ravi", "password": "correct-horse-battery-staple",
    })
    assert response.location == "/admin"
