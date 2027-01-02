"""Build crawler-readable pages from the same two local snapshots as the app."""
from pathlib import Path
from html import escape as h
import json, os, re
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parent
WEB=ROOT/'docs'
BASE=os.getenv('SITE_URL','').rstrip('/')
def read(name):
    return json.loads((WEB/name).read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
def url(file):
    return BASE+'/'+file if BASE else file
def ensure_home_cover():
    # The home preview is a hand-designed source asset. Seed empty staging
    # directories, but never overwrite a cover already supplied by the designer.
    target=WEB/'cover.png'
    if not target.is_file():
        source=ROOT/'docs'/'cover.png'
        if not source.is_file():
            raise FileNotFoundError('Missing home preview: docs/cover.png')
        target.write_bytes(source.read_bytes())
def cover(name,title,desc):
    image=Image.new('RGB',(1200,630),'#f7f7f3')
    draw=ImageDraw.Draw(image)
    font=os.getenv('FONT_PATH','C:/Windows/Fonts/malgunbd.ttf')
    if not Path(font).exists() and (WEB/(name+'.png')).is_file():return
    def write(y,txt,size,color='#172e34'):
        while True:
            f=ImageFont.truetype(font,size)
            if draw.textlength(txt,font=f)<1070:break
            size-=2
        draw.text((62,y),txt,font=f,fill=color)
    draw.ellipse((955,47,1145,237),fill='#ff694b')
    write(62,'생활 번역기    /    JAPAN WALK GUIDE',32,'#bd3c22')
    write(242,title,76)
    write(376,desc,34)
    draw.line((0,544,1200,544),fill='#172e34',width=9)
    for i,c in enumerate(['#d6441d','#007360','#8354a0','#2366bb']):
        x=80+i*346
        draw.ellipse((x-20,524,x+20,564),fill='white',outline=c,width=10)
    image.save(WEB/(name+'.png'))
def a(path,label):return f'<a href="{h(path)}">{h(label)}</a>'
def page(name,title,desc,content):
    cover(name,title,'역별 도보 거리 · 주변 가게 · 출구 후보' if name.startswith('station-') else desc)
    canonical='<link rel="canonical" href="'+h(url(name+'.html'))+'">' if BASE else ''
    html=f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{canonical}<title>{h(title)} | 생활 번역기</title><meta name="description" content="{h(desc)}">
<meta property="og:title" content="{h(title)}"><meta property="og:description" content="{h(desc)}"><meta property="og:image" content="{h(url(name+'.png'))}">
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="design.css">
<style>main{{max-width:820px;padding:30px 0}}h1{{margin:26px 0 10px}}h2{{margin:32px 0 10px}}li{{padding:12px 0;border-bottom:1px solid #d8e0df}}ul{{list-style:none;padding:0}}p{{margin:14px 0}}a{{display:inline-block;padding:4px 0}}</style><script defer src="panorama.js"></script><link rel="stylesheet" href="source-access.css"><script defer src="source-access.js"></script></head>
<body><main><div class="row"><a href="index.html">← 생활 번역기</a><a href="guide.html">모든 업종</a></div><h1>{h(title)}</h1><p>{h(desc)}</p>{content}
<p>역 대표점에서 분당 75m로 계산한 편도 예상치입니다. 출입구와 재고, 영업 여부는 방문 전에 확인하세요. 1,400m 이내 표본에 없는 지점은 제외했습니다.</p>
<footer><a href="https://www.genrank.com/ja-jp">출처: GenRank.com</a><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a><a href="geo.js" download>ODbL 가공 자료</a><a href="index.html">조건 바꿔 보기 →</a></footer></main></body></html>"""
    (WEB/(name+'.html')).write_text(html,encoding='utf8')
def build():
    feed=read('feed.js')
    if not feed:raise ValueError('Authenticated data required')
    plots=read('geo.js')['plots']
    code=(WEB/'app.js').read_text(encoding='utf8')
    def get(key):
        import ast
        return ast.literal_eval(re.search(r'const '+key+r'=(.*?);',code).group(1).replace('null','None'))
    groups=get('lists')
    brands=[x for row in groups for x in row if x]
    ko=get('kr')
    aliases=get('aka')
    cats=['카페','편의점','생활잡화','드러그스토어']
    topics={'ko-kr':['카페','편의점 도시락','균일가 생활용품','드러그스토어','버거','규동'],
            'ja-jp':['커피 체인','편의점','100엔숍','드러그스토어','버거','규동']}
    originals={}
    for lang,reg,country in [('ko','ko-kr','한국'),('ja','ja-jp','일본')]:
        entries=feed[lang]
        records=[*entries['list'],entries.get('burger'),entries.get('gyudon')]
        for title,row in zip(topics[reg],records):
            if row:originals[reg,row['slug']]=country+' '+title+' 원문'
    guide=''
    def source(lang,q):
        return '출처: GenRank.com · '+a('https://www.genrank.com/'+lang+'/q/'+q['slug'],originals[lang,q['slug']])+' · 측정 주 '+h(q['week'])
    references={}
    for i,cat in enumerate(cats):
        kr,ja=[feed[lang]['list'][i] for lang in ['ko','ja']]
        src='<p>'+source('ja-jp',ja)+'</p>'
        body=''
        for b in groups[i]:
            if not b:continue
            j=brands.index(b)
            count=max(ja['mentions'].get(x,0) for x in [b]+aliases.get(b,[]))
            references['brand-'+str(j)]=source('ja-jp',ja)
            if not count:
                # Keep shared brand URLs accurate even after a chain drops out of a weekly run.
                page('brand-'+str(j),ko[j]+' 가까운 일본 역',ko[j]+' · 이번 측정 주에는 언급을 확인할 수 없어요.',src+a('category-'+str(i)+'.html',cat+' 체인 비교'))
                continue
            rows=sorted((o['m'],k,o) for k,p in enumerate(plots) for o in p['opts'] if o['b']==b)
            locks=[-1]*4;locks[i]=j
            items=''
            for m,k,o in rows:
                p=plots[k]
                href='index.html#s='+str(k)+'&f=5311&m=5&t=0&l='+','.join(map(str,locks))
                items+='<li>'+a(href,p['city']+' · '+p['title']+'역')+'　'+str(m)+'m　'+a('https://www.openstreetmap.org/'+o['ref'],o['name'])+'</li>'
            label=ko[j]+' · '+str(count)+'/'+str(ja['models'])+'개 AI 언급'
            body+='<li>'+a('brand-'+str(j)+'.html',label)+'　도보 후보 '+str(len(rows))+'개 역</li>'
            page('brand-'+str(j),ko[j]+' 가까운 일본 역',label+' · '+str(len(rows))+'개 역에서 찾은 지점',src+a('category-'+str(i)+'.html',cat+' 체인 비교')+('<ul>'+items+'</ul>' if items else '<p>현재 조사 구역에서 연결된 지점이 없어요. 다른 체인을 선택해 보세요.</p>'))
        qlinks=''
        for lang,reg,q in [('한국','ko-kr',kr),('일본','ja-jp',ja)]:
            references['q-'+q['slug']]=source(reg,q)
            title=lang+' '+topics[reg][i]+' 추천 질문'
            qlinks+=a('q-'+q['slug']+'.html',title)+'　'
            evidence='<p>'+source(reg,q)+'</p><p>정상 응답을 보낸 AI별로 답변에 해당하는 동일 표기를 한 번만 셉니다. 매출이나 품질을 뜻하지 않습니다. 한국과 일본 질문의 범위는 다를 수 있어요.</p>'
            data=''.join('<li>'+h(x)+'　'+str(n)+' / '+str(q['models'])+'</li>' for x,n in sorted(q['mentions'].items(),key=lambda kv:-kv[1])[:6])
            page('q-'+q['slug'],title,title+' · '+q['week']+' 측정 주 · AI '+str(q['models'])+'개의 답변에서 자주 나온 표기',evidence+'<ul>'+data+'</ul>'+a('category-'+str(i)+'.html','일본 '+cat+' 도보 후보 보기'))
        page('category-'+str(i),'일본 '+cat+' 도보 비교',f'한일 추천 질문과 {len(plots)}개 역에서 찾은 '+cat+' 체인',qlinks+src+'<ul>'+body+'</ul><p>지도와 연결한 체인만 표시합니다. 별칭이 여러 개면 최대 단일 표기 수를 사용합니다.</p>')
        guide+='<h2>'+a('category-'+str(i)+'.html',cat)+'</h2>'+qlinks+src+'<ul>'+body+'</ul>'
    archive='<p>질문별로 정상 응답한 AI 중 해당 이름을 답변에 포함한 AI 수를 집계했습니다. 다른 표기는 따로 표시합니다. 공식 사이트가 열리지 않을 때도 이 자료를 확인할 수 있어요.</p>'
    for lang,reg,label in [('ko','ko-kr','한국'),('ja','ja-jp','일본')]:
        items=feed[lang]
        records=[*items['list'],items.get('burger'),items.get('gyudon')]
        for title,row in zip(topics[reg],records):
            if not row:continue
            archive+='<section id="'+h(row['slug'])+'"><h2>'+label+' · '+title+'</h2><p>'+source(reg,row)+' · 응답 AI '+str(row['models'])+'곳</p>'
            archive+='<ol>'+''.join('<li>'+h(n)+'　'+str(v)+' / '+str(row['models'])+'</li>' for n,v in sorted(row['mentions'].items(),key=lambda it:-it[1]))+'</ol></section>'
    page('measurements','한일 브랜드 언급 집계','GenRank.com API · 질문별 측정 주와 원본 링크',archive)
    browse=a('directory.html','역·브랜드별 가이드 찾기 →')
    guide='<p>'+browse+'　'+a('measurements.html','전체 질문 집계와 원본 링크')+'</p>'+guide
    from station_pages import generate
    generate(page,a,plots,feed,brands,ko,aliases,source)
    page('guide','일본 체인별 도보 가이드',f'일본 47개 도도부현 {len(plots)}개 역에서 평소 가던 가게를 찾아보세요.',guide)
    ensure_home_cover()
    index=WEB/'index.html'
    s=index.read_text(encoding='utf-8-sig')
    s=re.sub('<meta property="og:image" content="[^"]*">','<meta property="og:image" content="'+h(url('cover.png'))+'">',s)
    s=re.sub('<div id="guide">.*?</div>','<div id="guide">'+browse+'　<a href="stations.html">일본 역별 도보 가이드 →</a>　<a href="guide.html">일본 체인별 도보 가이드 →</a><p>'+ '　'.join(a('category-'+str(i)+'.html',cat) for i,cat in enumerate(cats))+'</p>'+source('ja-jp',feed['ja']['list'][0])+' · 일본 카페</div>',s)
    import subprocess,shutil
    if shutil.which('node'):
        morning=subprocess.check_output(['node',str(ROOT/'morning-render.cjs')]).decode('utf8')
        s=re.sub('<!-- morning:start -->.*?<!-- morning:end -->',lambda _: '<!-- morning:start -->'+morning+'<!-- morning:end -->',s,flags=re.S)
        data=json.loads(subprocess.check_output(['node',str(ROOT/'prerender.cjs')]))
        starter='<section id="staticResult"><h2>'+a('station-'+str(data['station'])+'.html',data['city']+' '+data['title']+'역')+'</h2>'
        starter+='<p>기본 예시 · 편도 5분 이내 주 '+str(data['requested'])+'회 중 '+str(data['visits'])+'회 조건 일치</p>'
        starter+='<p>도쿄 카페 · 도보 5분 표본 비교 · '+h(data['reach'])+' · '+source('ja-jp',feed['ja']['list'][0])+'</p>'
        for item in data['results']:
            if not item:continue
            starter+='<p>'+h(item['name'])+' '+str(item['m'])+'m · AI '+str(item['mentions'])+'/'+str(item['models'])+' · '+source('ja-jp',{'slug':item['question'],'week':item['week']})+'</p>'
        starter+='</section>'
        s=re.sub('<section id="staticResult">.*?</section>','',s)
        s=s.replace('<div class="workspace">',starter+'<div class="workspace">')
    s=re.sub('<link rel="canonical" href="[^"]*">','',s)
    robots='User-agent: *\nAllow: /\n'
    if BASE:
        s=s.replace('</head>','<link rel="canonical" href="'+h(BASE+'/')+'"></head>')
    index.write_text(s,encoding='utf8')
    from directory_pages import build_directory
    build_directory(WEB,plots,references,cover,url,BASE)
    from share_meta import build_cards
    build_cards(WEB,BASE)
    if BASE:
        robots+='Sitemap: '+BASE+'/sitemap.xml\n'
        from xml.sax.saxutils import escape
        entries=''.join('<url><loc>'+escape(url('' if p.name=='index.html' else p.name))+'</loc></url>' for p in sorted(WEB.glob('*.html')))
        (WEB/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries+'</urlset>',encoding='utf8')
    (WEB/'robots.txt').write_text(robots,encoding='utf8')
if __name__=='__main__':
    from guard import preflight
    preflight()
    build()
    preflight()
