import io
from pathlib import Path

import pytest
from sqlalchemy import create_engine, insert

from app import create_app
from app.extensions import db
from app.models import SiteSetting
from config import TestConfig
from scripts.migrate_sqlite_to_postgres import main
from test_cloudinary_storage import install_fake_cloudinary, png_upload


def test_vercel_uses_writable_instance_and_requires_postgres(tmp_path):
    class Hosted(TestConfig):
        INSTANCE_PATH = tmp_path / "runtime"
        UPLOAD_FOLDER = INSTANCE_PATH / "uploads"
        RESUME_FOLDER = INSTANCE_PATH / "resume"
        REQUIRE_PERSISTENT_STORAGE = True
        SECRET_KEY = "test-secret-for-runtime-configuration"

    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        create_app(Hosted)
    Hosted.SQLALCHEMY_DATABASE_URI = "postgresql+psycopg://localhost/portfolio_test"
    app = create_app(Hosted)
    assert Path(app.instance_path) == Hosted.INSTANCE_PATH
    assert Hosted.UPLOAD_FOLDER.is_dir() and Hosted.RESUME_FOLDER.is_dir()


def test_cloud_only_upload_rejects_local_fallback(app):
    from app.media_storage import store_image
    from werkzeug.datastructures import FileStorage

    app.config.update(REQUIRE_PERSISTENT_STORAGE=True, CLOUDINARY_CLOUD_NAME=None)
    stream, filename = png_upload()
    with app.app_context(), pytest.raises(ValueError, match="require Cloudinary"):
        store_image(FileStorage(stream=stream, filename=filename), "ravi-portfolio/projects")
    assert not tuple(app.config["UPLOAD_FOLDER"].iterdir())


def test_hosted_resume_upload_stores_persistent_url(app, client, auth, monkeypatch):
    import sys

    install_fake_cloudinary(monkeypatch, [])
    url = "https://res.cloudinary.com/demo/raw/upload/v1/ravi-portfolio/resumes/resume-test.pdf"

    def upload(stream, **options):
        assert options["resource_type"] == "raw"
        assert options["public_id"].endswith(".pdf")
        assert stream.read().startswith(b"%PDF-")
        return {"secure_url": url}

    monkeypatch.setattr(sys.modules["cloudinary.uploader"], "upload", upload)
    app.config.update(REQUIRE_PERSISTENT_STORAGE=True, CLOUDINARY_CLOUD_NAME="demo",
                      CLOUDINARY_API_KEY="test-key", CLOUDINARY_API_SECRET="test-secret")
    auth.login()
    response = client.post("/admin/resume", data={"resume": (io.BytesIO(b"%PDF-1.4\n"), "test.pdf")})
    assert response.status_code == 302
    assert client.get("/resume/download").location == url
    assert not tuple(app.config["RESUME_FOLDER"].iterdir())


def test_migration_preview_preserves_source_and_refuses_sqlite_target(tmp_path, capsys, monkeypatch):
    source_path = tmp_path / "source.sqlite3"
    engine = create_engine(f"sqlite:///{source_path.as_posix()}")
    db.metadata.create_all(engine)
    with engine.begin() as connection:
        connection.execute(insert(SiteSetting), {"key": "name", "value": "Private test value"})
    engine.dispose()
    original = source_path.read_bytes()

    source = ["--sqlite", str(source_path)]
    assert main(source) == 0
    output = capsys.readouterr().out
    assert "site_settings: 1" in output
    assert "Private test value" not in output
    monkeypatch.setenv("PORTFOLIO_MIGRATION_DATABASE_URL", "sqlite:///unused.sqlite3")
    assert main([*source, "--apply"]) == 1
    assert source_path.read_bytes() == original


def test_migration_refuses_missing_source_without_creating_it(tmp_path):
    missing = tmp_path / "missing.sqlite3"
    assert main(["--sqlite", str(missing)]) == 1
    assert not missing.exists()
