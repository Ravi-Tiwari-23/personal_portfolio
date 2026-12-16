"""Read-only review of approved public destinations; no page-load dependency."""
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from pathlib import Path
import json

urls = [
    'https://printeze.in',
    'https://your-home-flame.vercel.app',
    'https://github.com/Ravi-Tiwari-23/Book-formatter',
    'https://github.com/Ravi-Tiwari-23/campustrack-student-management',
    'https://github.com/Ravi-Tiwari-23/estate_v2',
    'https://github.com/Ravi-Tiwari-23/ZaraTech-blog_page',
]

def check(url):
    try:
        with urlopen(Request(url, headers={'User-Agent':'Portfolio-Link-Review/2.0'}), timeout=20) as response:
            response.read(64)
            return {'url':url, 'status':response.status, 'final_url':response.url}
    except HTTPError as error:
        return {'url':url, 'status':error.code}
    except (URLError, TimeoutError) as error:
        return {'url':url, 'status':'unverified', 'reason':type(error).__name__}

if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(check, urls))
    out = Path(__file__).resolve().parents[1] / 'output/portfolio-v2/link-checks.json'
    out.write_text(json.dumps(results, indent=2), encoding='utf-8')
    print(json.dumps(results, indent=2))
