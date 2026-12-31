"""Build the public tree only after validating the measurements and internal links."""
import json, os, re, subprocess, datetime
from pathlib import Path
import guard, publish, sync
from directory_pages import metadata
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

def verify_directory(root,base):
    pages={p.name:p for p in root.glob('*.html')}
    directory=pages['directory.html'].read_text(encoding='utf8')
    links=set(re.findall(r'class="destination" href="([^"]+)"',directory))
    if links!=set(pages)-{'directory.html'}:raise ValueError('Directory page links are incomplete')
    for name in ('guide.html','index.html'):
        if 'href="directory.html"' not in pages[name].read_text(encoding='utf8'):
            raise ValueError('Missing directory navigation in '+name)
    seen=[set(),set(),set()]
    for name,path in pages.items():
        title,description,image=metadata(path)
        asset=Path(urlsplit(image).path).name
        if not (root/asset).is_file():raise ValueError('Missing preview for '+name)
        for index,value in enumerate([title,description,asset]):
            if value in seen[index]:raise ValueError('Duplicate search metadata for '+name)
            seen[index].add(value)
    if base:
        urls=[e.text for e in ET.parse(root/'sitemap.xml').iter() if e.tag.endswith('}loc')]
        expected={base+'/'+('' if name=='index.html' else name) for name in pages}
        if set(urls)!=expected or len(urls)!=len(expected):raise ValueError('Sitemap does not match public pages')

def verify_sources(data):
    archive=(web/'measurements.html').read_text(encoding='utf8')
    links=set()
    for i,(lang,locale) in enumerate([('ko','ko-kr'),('ja','ja-jp')]):
        country=data[lang]
        expected=[pair[i] for pair in sync.QUESTIONS]+['restaurant-brands-best-general-3'+('-ja' if i else '')]
        records=country['list']+[country['burger']]
        if i:
            expected.append('restaurant-brands-best-gyudon')
            records.append(country['gyudon'])
        for k,(slug,r) in enumerate(zip(expected,records,strict=True)):
            url='https://www.genrank.com/'+locale+'/q/'+slug
            if r['slug']!=slug or r['week']!=country['run'] or not r['mentions'] or not all(0<v<=r['models'] for v in r['mentions'].values()):
                raise ValueError('Invalid source '+slug)
            tag='<section id="'+slug+'">'
            if archive.count(tag)!=1:raise ValueError('Missing archive '+slug)
            pages=[archive.split(tag)[1].split('</section>')[0]]
            if k<4:pages.append((web/('q-'+slug+'.html')).read_text(encoding='utf8'))
            if any('href="'+url+'"' not in page or r['week'] not in page for page in pages):
                raise ValueError('Missing link or week '+slug)
            links.add(url)
    return links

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
        verify_directory(web,publish.BASE)
    else:
        print('::warning::Refresh failed. Serving last verified snapshot.')
    links=verify_sources(data)
    for page in web.glob('*.html'):
        body=page.read_text(encoding='utf-8-sig')
        for url in re.findall(r'href="(https://www.genrank.com/[^"]+/q/[^"]*)"',body):
            if url not in links:raise ValueError(page.name+' unexpected question URL')
        for tag in ('<title>','name="description"','og:image','<h1','genrank.com'):
            if tag not in body:raise ValueError(page.name+' missing '+tag)
        if 'noindex' in body.lower():raise ValueError(page.name)
        for target in re.findall(r'(?:href|src)="([a-zA-Z0-9_./-]+\.(?:html|js|css|png))',body):
            if not (web/target).is_file():raise ValueError(page.name+' missing '+target)
    for p in web.glob('*.js'):
        subprocess.run(['node','--check',str(p)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['node','test_evidence.cjs'],check=True)
    subprocess.run(['node','test_morning.cjs']+([] if failed else ['--fresh']),check=True)
    for test in ['test_routes.cjs','test_compare.cjs','test_lens.cjs','test_alarm.cjs','test_trip.cjs','test_friend.cjs','test_hours.cjs','test_stay.cjs','test_routine.cjs','test_food_prices.cjs','test_hotel.cjs','test_rooms.cjs','test_stock.cjs']:
        subprocess.run(['node',test],check=True)
    guard.verify([p for p in web.rglob('*') if p.is_file()])
    print('Verified pages',len(list(web.glob('*.html'))))
if __name__=='__main__':main()
