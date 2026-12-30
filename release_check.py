"""Build the public tree only after validating the measurements and internal links."""
import json, os, re, subprocess, datetime
from pathlib import Path
import guard, publish
web=publish.WEB
def main():
    guard.preflight()
    data=publish.read('feed.js')
    for lang,country in data.items():
        assert len(country['list'])==4
        for row in country['list']:
            assert row['week']==country['run'] and row['models']>0
            assert row['mentions'] and all(0<n<=row['models'] for n in row['mentions'].values())
    failed=os.getenv('FETCH_STATUS')=='failure'
    health=web/'health.js'
    flags='window.SYNC_ERROR='+json.dumps(failed)+';'
    health.write_text(flags,encoding='utf8')
    if not failed:
        publish.build()
    else:
        print('::warning::Refresh failed. Serving last verified snapshot.')
    for page in web.glob('*.html'):
        body=page.read_text(encoding='utf-8-sig')
        for tag in ('<title>','name="description"','og:image','<h1','genrank.com'):
            if tag not in body:raise ValueError(page.name+' missing '+tag)
        if 'noindex' in body.lower():raise ValueError(page.name)
        for target in re.findall(r'(?:href|src)="([a-zA-Z0-9_./-]+\.(?:html|js|css|png))',body):
            if not (web/target).is_file():raise ValueError(page.name+' missing '+target)
    for p in web.glob('*.js'):
        subprocess.run(['node','--check',str(p)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['node','test_evidence.cjs'],check=True)
    guard.verify([p for p in web.rglob('*') if p.is_file()])
    print('Verified pages',len(list(web.glob('*.html'))))
if __name__=='__main__':main()
