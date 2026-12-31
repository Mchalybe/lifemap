"""Build an HTML guide from the same titles, descriptions and images the pages publish."""
from html import escape as h, unescape
from pathlib import Path
import re
from urllib.parse import urlsplit


def metadata(path):
    with path.open(encoding='utf-8-sig') as f:
        head=f.read(8192).split('</head>')[0]
    fields=[]
    for pattern in (r'<title>([^<]+)</title>',r'<meta name="description" content="([^"]+)"',
                    r'<meta property="og:image" content="([^"]+)"'):
        matches=re.findall(pattern,head)
        if len(matches)!=1 or not matches[0].strip():
            raise ValueError(path.name+' missing or duplicate page metadata')
        fields.append(unescape(matches[0]))
    return tuple(fields)


def build_directory(web,plots,references,cover,url,base):
    groups={'category':'업종','brand':'브랜드','q':'한일 질문','station':'역','other':'이용 안내'}
    rows={key:[] for key in groups}
    cards={}
    for path in sorted(web.glob('*.html')):
        if path.name=='directory.html':continue
        group=path.stem.partition('-')[0]
        if group not in groups:group='other'
        title,desc,image=metadata(path)
        asset=Path(urlsplit(image).path).name
        if not re.fullmatch(r'[\w.-]+\.(png|jpg|webp)',asset):
            raise ValueError(path.name+' invalid preview asset')
        name=title.split(' | ')[0]
        if group=='station':
            station=plots[int(path.stem.split('-')[1])]
            name=station['city']+' · '+station['title']+'역'
        elif group=='brand':
            name=name.removesuffix(' 가까운 일본 역')
        elif path.stem=='index':
            name='생활 번역기 첫 화면'
        ref=references.get(path.stem,'')
        text='<a class="destination" href="'+h(path.name)+'">'+h(name)+'</a>'
        row='<li data-image="'+h(asset)+'" data-title="'+h(title)+'" data-desc="'+h(desc)+'">'+text
        if group=='station':row+='<span lang="ja">'+h(station['jp'])+'</span>'
        if ref:row+='<small hidden>'+ref+'</small>'
        rows[group].append((name,row+'</li>'))
        cards[path.stem]=(text,asset,desc)
    groups={key:label for key,label in groups.items() if rows[key]}
    count=sum(map(len,rows.values()))
    nav=''.join(f'<a href="#{key}">{label} <b>{len(rows[key])}</b></a>' for key,label in groups.items())
    sections=''.join(f'<section id="{key}"><h2>{label}</h2><ul>'+
                     ''.join(row for _,row in sorted(rows[key]))+'</ul></section>' for key,label in groups.items())
    feature=[]
    sample=next((i for i,p in enumerate(plots) if p['title']=='니시신주쿠'),0)
    for key in ('category-0','station-'+str(sample),'measurements'):
        if key not in cards:continue
        text,asset,desc=cards[key]
        feature.append(f'<article><img width="1200" height="630" src="{h(asset)}" alt="">{text}<p>{h(desc)}</p></article>')
    title='역·브랜드별 가이드 찾기'
    desc=f'일본 {len(plots)}개 역 주변 매장과 도보 경로, 브랜드별 지점, 한일 추천 질문을 찾아보세요.'
    cover('directory',title,desc)
    canonical=f'<link rel="canonical" href="{h(url("directory.html"))}">' if base else ''
    page=f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{canonical}<title>{title} | 생활 번역기</title><meta name="description" content="{h(desc)}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{h(desc)}"><meta property="og:image" content="{h(url('directory.png'))}">
<link rel="stylesheet" href="directory.css"><script defer src="directory.js"></script>
</head><body><main><header><a href="index.html">← 생활 번역기</a><a href="stations.html">도시별 역 목록</a></header>
<h1>{title}</h1><p>{desc}</p>
<div id="lookup" hidden><label for="query">가이드 검색</label>
<input id="query" type="search" placeholder="예시 · 신주쿠, 新宿, 편의점" autocomplete="off">
<button type="button" id="reset">지우기</button></div>
<nav aria-label="분류 바로가기">{nav}</nav>
<div id="featured">{''.join(feature)}</div>
<p role="status" id="found">전체 가이드 {count}개</p>
{sections}
<footer><a href="measurements.html">출처: GenRank.com · 측정 주와 원문</a><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></footer>
</main>
<dialog aria-labelledby="previewName"><form method="dialog"><button>닫기</button></form>
<img alt="" id="previewImage"><h2 id="previewName"></h2><p id="previewDesc"></p>
<div id="previewSource"></div><a id="openGuide">이 가이드 열기 →</a></dialog></body></html>"""
    (web/'directory.html').write_text(page,encoding='utf8')
