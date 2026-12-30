"""Run locally. The key stays in process memory. Publishes only minimal aggregate evidence."""
import re,datetime,json,os,time,sys,pathlib,collections,urllib.request,urllib.error
import email.utils, math
def retry_delay(headers,attempt):
    delay=2**(attempt+1)
    raw=(headers or {}).get('Retry-After','').strip()
    if raw.isdigit():
        return max(delay,int(raw)) if len(raw)<9 else 61
    if raw:
        try:
            until=email.utils.parsedate_to_datetime(raw)
            return max(delay,math.ceil(until.timestamp()-time.time()))
        except (TypeError,ValueError,OverflowError,OSError):
            pass
    return delay

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None
ROOT=pathlib.Path(__file__).resolve().parent
QUESTIONS=[
('cafes-best-general','coffee-shop-chains-ja'),
('convenience-store-lunch-boxes','retail-convenience-best-general'),
('fixed-price-household-goods-stores','retail-variety-best-hundred-yen'),
('drugstore-chain-stores','retail-drugstores-best-general')]
def aggregate(q,slug):
    root=q.get('data',q)
    if root['question']['slug']!=slug or root['question'].get('status')=='retired':
        raise ValueError('질문이 바뀌었습니다. '+slug)
    datetime.date.fromisoformat(root['week_start'])
    rows=[v for v in root['responses'] if v['status']=='ok']
    if any(type(v.get('model_id')) not in (int,str) or not str(v['model_id']).strip() for v in rows):
        raise ValueError('모델 식별자 누락')
    names=collections.defaultdict(set)
    for v in rows:
        for e in v['entities']:
            if e.get('role')=='answer':
                label=e['name']
                if not isinstance(label,str) or not 1<=len(label)<=160 or any(ch in label for ch in '<>\r\n') or label in ('__proto__','constructor','prototype'):
                    raise ValueError('잘못된 응답 형식')
                names[label].add(v['model_id'])
    if not names:raise ValueError('응답이 비어 있습니다. '+slug)
    return dict(slug=slug,week=root['week_start'],models=len({v['model_id'] for v in rows}),mentions={k:len(v) for k,v in names.items()})
def sync(key,status=print):
    key=key.strip()
    if not re.fullmatch(r'grk_[A-Za-z0-9_-]+',key):
        raise ValueError('발급된 키 형식을 확인하세요.')
    op=urllib.request.build_opener(NoRedirect())
    def fetch(path):
        req=urllib.request.Request('https://www.genrank.com/api/v2/'+path,headers={'Authorization':'Bearer '+key,'Accept':'application/json'})
        for attempt in range(3):
            delay=2**(attempt+1)
            try:
                with op.open(req,timeout=20) as r:return json.load(r)
            except urllib.error.HTTPError as e:
                if e.code not in (429,500,502,503,504) or attempt==2:raise
                delay=retry_delay(e.headers,attempt)
                if delay>60:raise
            except urllib.error.URLError:
                if attempt==2:raise
            time.sleep(delay)
    dest=ROOT/'docs'/'feed.js'
    old=dest.read_text(encoding='utf8').strip() if dest.exists() else ''
    cache=json.loads(old.removeprefix('window.FEED=').rstrip(';')) if old else None
    data={}
    for lang,i in [('ko',0),('ja',1)]:
        status(lang+' · 완료된 측정판 확인 중')
        obj=fetch('runs?language='+lang)
        latest=max(r['week_start'] for r in obj.get('data',obj)['runs'] if r['status']=='completed')
        if datetime.date.fromisoformat(latest).isoformat()!=latest:raise ValueError('잘못된 측정 주')
        if cache and latest<cache[lang]['run']:raise ValueError('이전 측정 주로 되돌릴 수 없습니다.')
        if cache and all(r.get('week')==latest for r in cache[lang]['list']) and cache[lang]['run']==latest and [r['slug'] for r in cache[lang]['list']]==[p[i] for p in QUESTIONS]:
            data[lang]=cache[lang];continue
        result=[]
        for pair in QUESTIONS:
            slug=pair[i];status(lang+' · '+slug)
            q=fetch('questions/'+slug+'/results?language='+lang)
            record=aggregate(q,slug)
            if record['week']!=latest:raise ValueError('측정 주 불일치')
            result.append(record)
            time.sleep(.4)
        data[lang]={'run':latest,'list':result}
    for lang in data:
        for group in ('gyudon','burger'):
            if cache and cache[lang].get(group):data[lang][group]=cache[lang][group]
    if data['ja'].get('gyudon',{}).get('week')!=data['ja']['run']:
        slug='restaurant-brands-best-gyudon'
        try:
            record=aggregate(fetch('questions/'+slug+'/results?language=ja'),slug)
            if record['week']==data['ja']['run']:data['ja']['gyudon']=record
        except (OSError,ValueError,KeyError,TypeError) as exc:
            if isinstance(exc,urllib.error.HTTPError) and exc.code in (401,403,429,503):raise
            status('규동 질문을 갱신하지 못해 공개 측정 주를 유지합니다.')
    for lang,slug in [('ko','restaurant-brands-best-general-3'),('ja','restaurant-brands-best-general-3-ja')]:
        if data[lang].get('burger',{}).get('week')==data[lang]['run']:continue
        try:
            time.sleep(.4)
            result=aggregate(fetch('questions/'+slug+'/results?language='+lang),slug)
            if result['week']==data[lang]['run']:data[lang]['burger']=result
        except (OSError,ValueError,TypeError,KeyError) as exc:
            if isinstance(exc,urllib.error.HTTPError) and exc.code in (401,403,429,503):raise
            status('버거 질문은 기존 공개 자료를 사용합니다.')
    from guard import check
    for country in data.values():
        for row in country['list']:
            if row['week']!=country['run'] or not row['mentions'] or not row['models']:raise ValueError('집계 검증 실패')
    encoded=json.dumps(data,ensure_ascii=False)
    if key in encoded:raise ValueError('응답에 인증 정보가 포함되어 저장을 중단했습니다.')
    check('feed.js',encoded.encode())
    tmp=dest.with_suffix('.js.tmp')
    tmp.write_text('window.FEED='+json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')+';',encoding='utf8')
    os.replace(tmp,dest)
def main():
    from guard import preflight
    preflight()
    import getpass
    k=os.environ.get('GENRANK_API_KEY')
    if not k:
        if not sys.stdin.isatty():sys.exit('Interactive terminal required')
        k=getpass.getpass('Paste GenRank key (hidden) and press Enter: ').strip()
    health=ROOT/'docs'/'health.js'
    if '--fetch-only' in sys.argv:
        if not re.fullmatch(r'grk_[A-Za-z0-9_-]+',k.strip()):
            sys.exit('Invalid GenRank secret format')
        try:sync(k)
        except Exception as e:
            print('API 갱신 실패',getattr(e,'code',type(e).__name__))
            sys.exit(1)
        return
    while True:
        try:
            sync(k)
            from publish import build
            build()
            health.write_text('window.SYNC_ERROR=false;',encoding='utf8')
            print('동기화 완료. 새로 고침하면 최신 저장 자료가 표시됩니다.')
        except Exception as e:
            health.write_text('window.SYNC_ERROR=true;',encoding='utf8')
            reason='HTTP '+str(e.code) if isinstance(e,urllib.error.HTTPError) else type(e).__name__
            print('갱신 오류 · '+reason+' · 401 키 확인, 429 한도 확인. 페이지 생성에는 Pillow가 필요합니다.')
            if '--watch' not in sys.argv:sys.exit(1)
        if '--watch' not in sys.argv:break
        print('6시간 뒤 다시 확인합니다. 종료하려면 Ctrl+C를 누르세요.',flush=True)
        time.sleep(21600)
if __name__=='__main__':main()
