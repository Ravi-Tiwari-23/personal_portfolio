"""Read-only field preview and preservation manifest; no startup seeding."""
import json
import os
from pathlib import Path
import hashlib

os.environ["AUTO_SEED"] = "0"
from run import app
from app.models import Certificate, ContactMessage, Project, ProjectImage, Skill, User
from app.portfolio_v2 import plan_v2_update

folder = Path(__file__).resolve().parents[1] / "output/portfolio-v2"
folder.mkdir(parents=True, exist_ok=True)
with app.app_context():
    plan = plan_v2_update()
    if not plan["already_applied"]:
        (folder / f"content-preview-{plan['version']}.json").write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")
    manifest = {
        "projects": [{"id": p.id, "slug": p.slug, "published": p.published, "featured": p.featured, "thumbnail": p.thumbnail} for p in Project.query.order_by(Project.id)],
        "images": [{"id": i.id, "project_id": i.project_id, "path": i.image_path, "order": i.display_order} for i in ProjectImage.query.order_by(ProjectImage.id)],
        "skills": [{"id": s.id, "active": s.is_active, "order": s.display_order} for s in Skill.query.order_by(Skill.id)],
        "certificates": [{"id": c.id, "active": c.is_active, "order": c.display_order, "image": c.image_url} for c in Certificate.query.order_by(Certificate.id)],
        "messages_count": ContactMessage.query.count(), "users_count": User.query.count(),
        "media_hashes": {},
    }
    for key in ["UPLOAD_FOLDER", "RESUME_FOLDER"]:
        directory = Path(app.config[key])
        for file in sorted(directory.rglob("*")):
            if file.is_file():
                manifest["media_hashes"][key + "/" + str(file.relative_to(directory))] = hashlib.sha256(file.read_bytes()).hexdigest()
    target = folder / "preservation-manifest.json"
    if target.exists():
        previous = json.loads(target.read_text(encoding="utf-8"))
        assert previous == manifest, "Unexpected change to preserved rows, visibility, order or media."
        print("Preservation manifest matches: project IDs/slugs/visibility/media, skills, certificates, account and inbox counts.")
    else:
        target.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        print("Saved preservation manifest; no private message or account contents included.")
    print(f"Eligible changes: {len(plan['changes'])}; preserved conflicts: {len(plan['conflicts'])}")
    print(json.dumps([{"kind": c["kind"], "key": c["key"], "field": c["field"]} for c in plan["conflicts"]], indent=2))
