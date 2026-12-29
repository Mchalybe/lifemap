from html import escape as h
from urllib.parse import quote
def generate(page,a,plots,feed,brands,ko,aliases,source):
    import json
    from pathlib import Path
    approaches=json.loads((Path(__file__).parent/'approaches.json').read_text(encoding='utf8'))
    meals=json.loads((Path(__file__).parent/'docs'/'meals.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
    branches=json.loads((Path(__file__).parent/'docs'/'branches.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
    def extra(file):
        return json.loads((Path(__file__).parent/'docs'/file).read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
    paths=extra('meal-exits.js')
    gates=extra('gates.js')
    guides=extra('gate-guides.js')
    def gate_row(o):
        e=o.get('door') or paths.get(p['title'],{}).get(o['ref'])
        if not e:return ''
        label=e['code']+(' 후보' if e.get('unnamed') else ' 출구 후보')
        return '　'+a('https://www.openstreetmap.org/'+e['ref'],label)+'부터 약 '+str(e['m'])+'m'
    cities={}
    cats=['커피','편의점','생활잡화','드러그스토어']
    for k,p in enumerate(plots):
        title=p['title']+'역'
        name='station-'+str(k)
        cities.setdefault(p['city'],[]).append(a(name+'.html',title))
        center=quote(','.join(map(str,p['center'])))
        path='index.html#s='+str(k)+'&station='+quote(p['title'])+'&f=5311&m=5&t=0&l=-1,-1,-1,-1'
        body='<div class="row">'+a(path,'내 조건으로 비교 →')+a('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+center,'역 주변 거리뷰')+'</div>'
        body+='<p>지도에 연결된 체인마다 가까운 한 지점만 보여 드려요. 출구부터의 거리는 역 안의 이동을 제외한 별도 추정치예요.</p>'
        options=p['exits'] or gates.get(p['title'],[])
        body+='<h2>'+h(title)+' 출구와 출발점</h2>'
        if options:
            named=list(dict.fromkeys(e['code'] for e in options if not e.get('unnamed')))
            body+='<p>지도 출입구 후보 '+str(len(options))+'개 · '+('이름과 번호 '+h(' · '.join(named)) if named else '공식 명칭 미확인')+'</p>'
            if any(e.get('unnamed') or e['proof']=='rail' for e in options):
                body+='<p>방향은 역 대표점에서 본 위치예요. 이름이 없거나 역 연결이 추정된 곳은 현장 안내판을 확인하세요.</p>'
        else:
            body+='<p>자동으로 연결할 출구를 확인하지 못했어요. 역 안내를 확인하고 가게 지도에서 출발점을 직접 지정하세요.</p>'
        if p['jp'] in guides:body+=a(guides[p['jp']],p['jp']+'駅 역 안내 ↗')
        if p['edge']<750 or p['gap']>35:
            body+='<p>조사 경계나 보행로 연결 때문에 일부 거리의 오차가 클 수 있습니다.</p>'
        body+='<h2>역 주변 식당</h2>'+a(path+'&dine=1','한국 단골로 메뉴와 예산 맞추기 →')+'<ul>'
        for place in meals[p['title']]:
            review=approaches.get(p['title'])
            if review and review['ref']==place['ref']:
                body+='<li>'+a('https://www.openstreetmap.org/'+place['ref'],place['name'])+' · '+review['note']+' '+(a(review['url'],'시설·지점 안내') if review['url'] else '')+' · 역 대표점 우회 추정 '+str(place['m'])+'m</li>'
                continue
            warn=' · 우회 또는 입구 확인' if place['offset']>30 or (place['detour']>2.2 and place['m']>180) else ''
            ll=quote(','.join(map(str,place['ll'])))
            body+='<li>'+a('https://www.openstreetmap.org/'+place['ref'],place['name'])+' · '+str(place['m'])+'m'+warn+gate_row(place)+'　'+a('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+ll,'거리뷰')+'</li>'
        body+='</ul>'
        for i,cat in enumerate(cats):
            q=feed['ja']['list'][i]
            body+='<h2>'+a('category-'+str(i)+'.html',cat)+'</h2><small>'+source('ja-jp',q)+'</small><ul>'
            rows=[]
            for o in sorted(p['opts'],key=lambda o:o['m']):
                b=o['b']
                if i!=o['g'] or not any(n in q['mentions'] for n in [b]+aliases.get(b,[])):continue
                j=brands.index(b)
                ll=quote(','.join(map(str,o['ll'])))
                routes=a('https://www.google.com/maps/dir/?api=1&travelmode=walking&origin='+center+'&destination='+ll,'도보 길찾기')+'　'+a('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+ll,'거리뷰')
                row='<li><b>'+a('brand-'+str(j)+'.html',ko[j])+' · '+str(o['m'])+'m</b>　'+a('https://www.openstreetmap.org/'+o['ref'],o['name'])+'<br>'+routes
                row+=gate_row(o)
                if o['offset']>25 or o['detour']>=2.2 and o['m']>180:row+='<br><small>접근로 또는 우회 구간을 확인하세요.</small>'
                if o['ref'] in branches:
                    note,src=branches[o['ref']]
                    row+='<br><small>'+h(note)+' '+a(src,'공식 영업시간 확인')+'</small>'
                elif o['h']:row+='<br><small>지도에 시간 기록이 있으나 최신 영업 여부는 미확인입니다.</small>'
                rows.append(row+'</li>')
            body+=(''.join(rows) or '<li>조사 범위에서 확인한 후보가 없습니다.</li>')+'</ul>'
        body+=a('stations.html','도시별 전체 역 보기')
        page(name,p['city']+' '+title+' 도보 가이드',p['jp']+' 주변 추천 체인의 예상 거리와 출구 후보, 일본어 지점명과 거리뷰',body)
    page('stations','일본 역별 도보 가이드',str(len(cities))+'개 도시 · '+str(len(plots))+'개 역에서 숙소 주변 가게 미리 보기',''.join('<h2>'+city+'</h2><p>'+'　'.join(links)+'</p>' for city,links in cities.items()))
