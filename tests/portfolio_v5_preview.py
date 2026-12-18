"""Disposable V5 preview, with optional in-process requests for browser QA."""
import argparse
from base64 import b64decode, b64encode
from pathlib import Path
import json
import sys
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import create_app
from app.extensions import db
from app.portfolio_content import import_client_portfolio
from config import TestConfig

parser = argparse.ArgumentParser()
parser.add_argument("--bridge", action="store_true")
args = parser.parse_args()


class PreviewConfig(TestConfig):
    WEBSITE_OFFER_ENABLED = True
    WTF_CSRF_ENABLED = True
    SERVER_NAME = None
    UPLOAD_FOLDER = Path("output/portfolio-v5/uploads").resolve()
    RESUME_FOLDER = Path("output/portfolio-v5/resume").resolve()


app = create_app(PreviewConfig)
with app.app_context():
    db.create_all()
    import_client_portfolio()

if args.bridge:
    client = app.test_client(use_cookies=False)
    for line in sys.stdin:
        request = json.loads(line)
        url = urlsplit(request["url"])
        response = client.open(
            url.path,
            query_string=url.query,
            method=request["method"],
            headers=request["headers"],
            data=b64decode(request["body"]),
            base_url=f"{url.scheme}://{url.netloc}",
        )
        headers = dict(response.headers)
        headers.pop("Content-Length", None)
        print(json.dumps({"id": request["id"], "status": response.status_code, "headers": headers,
                          "body": b64encode(response.data).decode("ascii")}), flush=True)
else:
    app.run(host="127.0.0.1", port=5025, use_reloader=False)
