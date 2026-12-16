"""Asset comparison and local HTTP smoke measurements, not Core Web Vitals."""
import gzip
import json
from pathlib import Path
import statistics
import subprocess
from time import perf_counter
from urllib.request import urlopen
from urllib.error import HTTPError

root = Path(__file__).resolve().parents[1]
out = root / 'output/portfolio-v2'
baseline_files = {
    'css': ['main.css','portfolio-polish.css','notebook.css','client-portfolio.css','playground.css','skills.css','certificates.css'],
    'js': ['theme-init.js','notebook.js','playground.js','skills.js'],
}
current_files = {**baseline_files, 'css': ['workbench.css']}
assets = {}
for group, names in baseline_files.items():
    before, after = [], []
    for name in names:
        relative = f'app/static/{group}/{name}'
        old = subprocess.check_output(['git','show',f'e4ef8cd:{relative}'], cwd=root)
        before.append(old)
    after = [(root / f'app/static/{group}/{name}').read_bytes() for name in current_files[group]]
    assets[group] = {
        'baseline_raw_bytes': sum(map(len, before)), 'current_raw_bytes': sum(map(len, after)),
        'baseline_gzip_bytes': sum(len(gzip.compress(data, mtime=0)) for data in before),
        'current_gzip_bytes': sum(len(gzip.compress(data, mtime=0)) for data in after),
        'current_files': current_files[group],
    }
assets['playground_js_gzip_bytes'] = len(gzip.compress((root/'app/static/js/playground.js').read_bytes(), mtime=0))
assets['preview_png_bytes'] = (root/'app/static/images/ravi-exe-preview.png').stat().st_size
timings=[]
for _ in range(5):
    started=perf_counter()
    with urlopen('http://127.0.0.1:5000/', timeout=20) as response:
        body=response.read()
    timings.append(round((perf_counter()-started)*1000,2))
manifest=json.loads((out/'preservation-manifest.json').read_text())
routes=['/','/about','/projects','/contact','/robots.txt','/sitemap.xml','/admin','/resume/download','/does-not-exist']
routes += ['/projects/'+p['slug'] for p in manifest['projects'] if p['published']]
smoke=[]
for route in routes:
    try:
        response=urlopen('http://127.0.0.1:5000'+route,timeout=20)
    except HTTPError as error:
        response=error
    with response:
        response.read()
        smoke.append({'route':route,'status':response.status,'final_url':response.url})
result={'baseline_commit':'e4ef8cd','assets':assets,
        'local_http':{'samples_ms':timings,'median_ms':statistics.median(timings),'html_bytes':len(body)},
        'limits':'Unthrottled local development server. Gzip values are computed estimates, not observed transfer compression. No LCP, CLS, INP or production performance claim.',
        'routes':smoke}
(out/'measurements.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result,indent=2))
