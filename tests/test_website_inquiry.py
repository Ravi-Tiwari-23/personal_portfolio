import pytest

from app.extensions import db
from app.models import ContactMessage


def inquiry(**overrides):
    return {
        "name": "Ada Example", "email": "ada@example.com",
        "project_type": "business", "business": "Example Shop",
        "existing_url": "https://example.com", "budget": "Need an estimate",
        "timeline": "flexible", "message": "A responsive website for our shop and services.",
        **overrides,
    }


def test_offer_requires_explicit_activation(app, client):
    assert client.get("/services/web-development").status_code == 404
    assert "website-development" not in client.get("/").text
    assert "services/web-development" not in client.get("/sitemap.xml").text
    assert 'value="I need a website or web application"' in client.get("/contact?service=web-apps").text
    assert client.post("/contact?inquiry=website", data=inquiry()).status_code == 200
    with app.app_context():
        assert ContactMessage.query.count() == 0


def test_offer_page_and_server_side_prefill(app, client):
    app.config.update(WEBSITE_OFFER_ENABLED=True, CANONICAL_ORIGIN="https://ravi.printeze.in")
    home = client.get("/").text
    assert home.index('id="website-development"') < home.index('id="services"')
    assert "Explore my work" in home and "I need a website" in home
    landing = client.get("/services/web-development")
    assert landing.status_code == 200
    assert 'rel="canonical" href="https://ravi.printeze.in/services/web-development"' in landing.text
    assert '"@type": "Service"' in landing.text
    assert "services/web-development" in client.get("/sitemap.xml").text
    assert 'selected value="business"' in client.get("/contact?service=business").text
    assert 'selected value="custom_web_app"' in client.get("/contact?service=backend-apis").text
    assert "not-a-real-service" not in client.get("/contact?service=not-a-real-service").text
    assert "Inspired by" not in client.get("/contact?inquiry=website&project=private-draft").text


def test_website_inquiry_persists_and_reuses_private_inbox(app, client, auth):
    app.config["WEBSITE_OFFER_ENABLED"] = True
    path = "/contact?service=web-apps"
    assert client.post(path, data=inquiry()).status_code == 302
    assert client.post(path, data=inquiry()).status_code == 302
    with app.app_context():
        item = ContactMessage.query.one()
        assert item.subject == "I need a website or web application"
        assert (item.project_type, item.business, item.timeline) == ("business", "Example Shop", "flexible")
        assert item.budget == "Need an estimate" and item.existing_url == "https://example.com"
        path = f"/admin/messages/{item.id}"
    assert client.get(path).status_code == 302
    auth.login()
    detail = client.get(path)
    assert detail.status_code == 200
    assert "Example Shop" in detail.text and "Business websites" in detail.text


def test_website_inquiry_rejects_invalid_data_and_honeypot(app, client):
    app.config["WEBSITE_OFFER_ENABLED"] = True
    path = "/contact?inquiry=website"
    response = client.post(path, data=inquiry(project_type="invalid", existing_url="example.com", timeline="invalid"))
    assert response.status_code == 200
    assert 'href="#project_type"' in response.text and 'href="#existing_url"' in response.text
    assert "Example Shop" in response.text
    assert client.post(path, data=inquiry(website="spam")).status_code == 302
    with app.app_context():
        assert ContactMessage.query.count() == 0


@pytest.mark.parametrize("url", [
    "https://-invalid.example/", "https://bad-.example/", "https://has_underscore.example/",
    "https://example..com/", "https://123.456.789.999/", "https://example.com:",
    "https://[2001:db8::1]invalid/", "https://example.com:99999/",
])
def test_website_inquiry_rejects_malformed_website_hosts(app, client, url):
    app.config["WEBSITE_OFFER_ENABLED"] = True
    response = client.post("/contact?inquiry=website", data=inquiry(existing_url=url))
    assert response.status_code == 200
    assert 'href="#existing_url"' in response.text
    with app.app_context():
        assert ContactMessage.query.count() == 0


@pytest.mark.parametrize("url", [
    "", "https://www.example.com:8443/path", "https://bücher.example/",
    "http://192.0.2.1/", "https://[2001:db8::1]:8443/",
])
def test_website_inquiry_accepts_valid_or_omitted_website_hosts(app, client, url):
    app.config["WEBSITE_OFFER_ENABLED"] = True
    assert client.post("/contact?inquiry=website", data=inquiry(existing_url=url)).status_code == 302
    with app.app_context():
        assert ContactMessage.query.one().existing_url == (url or None)
