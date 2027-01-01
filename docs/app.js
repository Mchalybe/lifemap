'use strict';
const $=id=>document.getElementById(id),live=['ko','ja'].every(lang=>window.FEED?.[lang]?.list?.length===4&&window.FEED[lang].list.every(r=>r?.models>0&&r?.week&&r?.mentions))?window.FEED:null,plots=window.GEO.plots;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(u,t)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(t)+' ↗</a>';
const names=['커피 한 잔','편의점','생활잡화','드러그스토어'],ko=['카페 체인','간식과 간편식','균일가 용품','생활용품과 뷰티'],colors=['#d6441d','#007360','#8354a0','#2366bb'];
const ids=['coffee-shop-chains-ja','retail-convenience-best-general','retail-variety-best-hundred-yen','retail-drugstores-best-general'],kq=['cafes-best-general','convenience-store-lunch-boxes','fixed-price-household-goods-stores','drugstore-chain-stores'];
// The Korean lunch-box and Japanese convenience-store questions differ in scope.
const genTopics={ko:['카페','편의점 도시락','균일가 생활용품','드러그스토어'],ja:['커피 체인','편의점','100엔숍','드러그스토어']};
const genQuestion=(lang,i)=>(lang==='ko'?'한국 ':'일본 ')+genTopics[lang][i]+' 원문';
const lists=[['スターバックス','コメダ珈琲店','タリーズ','ドトール'],['7-ELEVEN','LAWSON','FamilyMart','MINISTOP'],['ダイソー','セリア','キャンドゥ','ワッツ'],['ウエルシア','コスモス薬品','マツモトキヨシ',null,'ココカラファイン']];
const kr=['스타벅스','코메다커피','털리스','도토루','세븐일레븐','로손','패밀리마트','미니스톱','다이소','세리아','캔두','왓츠','웰시아','코스모스약품','마쓰모토키요시','코코카라파인'];
const labels=Object.fromEntries(lists.flat().filter(Boolean).map((n,i)=>[n,kr[i]]));
const aka={'7-ELEVEN':['セブン-イレブン','セブンイレブン'],'LAWSON':['ローソン'],'FamilyMart':['ファミリーマート'],'MINISTOP':['ミニストップ'],'ドトール':['ドトールコーヒーショップ'],'タリーズ':['タリーズコーヒー'],'ダイソー':['DAISO'],'スターバックス':['スターバックスコーヒー']};
const choices=lists.map((a,i)=>a.filter(Boolean).map(b=>({b,v:live?Math.max(...[b,...aka[b]||[]].map(n=>live.ja.list[i].mentions[n]||0)):0,r:a.indexOf(b)+1})).filter(x=>!live||x.v).sort((x,y)=>y.v-x.v));
const cities=[...new Set(plots.map(p=>p.city))],modes={'직장인':[5,3,1,1],'여행자':[2,7,0,2],'생활 쇼핑':[1,1,4,3]};
let city=cities[0],f=[...modes['직장인']],limit=5,topOnly=false,selected='',locks=['','','',''],current,ranking;
const sum=()=>f.reduce((x,y)=>x+y,0);
const btn=(key,val,txt,on)=>'<button data-'+key+'="'+esc(val)+'" aria-pressed="'+on+'">'+txt+'</button>';
const badge=i=>'<span class="badge" style="--c:'+colors[i]+'">'+(i+1)+'</span>';
function prefs(){
 cityTabs();
 $('presets').innerHTML=Object.entries(modes).map(([m,a])=>btn('preset',m,m,String(a)===String(f))).join('');

 $('jobs').innerHTML=names.map((n,i)=>'<div class="job">'+badge(i)+'<button class="info" data-info="'+i+'"><b>'+n+'  ›</b><small>'+(labels[locks[i]]||ko[i])+'</small></button><div class="step"><button aria-label="'+n+' 줄이기" data-step="'+i+'" data-d="-1" '+(!f[i]?'disabled':'')+'>−</button><strong>'+f[i]+'회</strong><button aria-label="'+n+' 늘리기" data-step="'+i+'" data-d="1" '+(f[i]===7?'disabled':'')+'>+</button></div></div>').join('');
 $('tot').textContent='주 '+sum()+'회';$('top').disabled=!live;$('top').checked=topOnly;
 $('toggleLabel').textContent=live?'최다 언급 체인만 · 직접 지정 제외':'측정 자료 없음';
 $('status').textContent=live?'출처: GenRank.com · 일본 측정 주 '+live.ja.run+' · 한국 '+live.ko.run:'API 자료 없음 · 체인 목록과 보행망으로 체험 중';
 if(window.SYNC_ERROR)$('status').textContent+=' · 갱신 실패, 마지막 저장 자료를 표시합니다.';
}
function render(){
 prefs();
 ranking=plots.filter(p=>p.city===city).map(p=>score(p)).sort(rankPlaces);
 current=ranking.find(r=>r.p.title===selected)||ranking[0];
 const {p,count,stops}=current;
 $('weekHint').textContent=p.title+'역 · 주 '+sum()+'회 중 '+count+'회가 도보 '+limit+'분 이내';
 $('rankHint').textContent=city+' '+ranking.length+'개 역 · 두 역을 골라 비교';
 $('ranks').innerHTML=ranking.map(({p:q,count:h,total:d,kept:v},i)=>'<button class="choice" aria-pressed="'+(p===q)+'" data-pick="'+i+'"><span>'+q.title+'<small>'+(h?Math.round(d/h)+'m':'—')+(why.some(a=>a.length)?' · 조건 '+v+'회':'')+'</small></span><strong>'+v+' / '+sum()+'</strong><i style="--w:'+100*v/(sum()||1)+'%"></i></button>').join('');
 $('rankSources').innerHTML=weeklyLinks();
 $('hint').textContent='시간과 선택한 조건을 모두 충족한 주간 횟수순입니다. 동점이면 시간 내 방문 수, 조건 일치 수, 언급 기준 충족 수, 짧은 거리순이에요.';
 $('citytype').innerHTML=city+'　 /　 '+(ranking.length===1?'단일 역 표본':sum()?(ranking.indexOf(current)+1)+'위':'조건 선택')+'　<a href="station-'+plots.indexOf(p)+'.html">주변 체인 전체 보기 ›</a>';
 $('station').innerHTML=esc(p.title)+'역<small>'+esc(p.jp)+'</small>';
 $('score').innerHTML='<small>조건 충족</small><b>'+current.kept+'</b> / '+sum()+'회';
 let base=score(p,true),more=score(p,false),gap=more.count-base.count,first=more.stops.findIndex((s,i)=>f[i]&&s&&s.m<=limit*75&&(!base.stops[i]||base.stops[i].m>limit*75)),ext=score(p,topOnly,limit+2).count-count;
 let story=gap?(topOnly?'다른 체인도 허용하면 ':'최다 언급 체인만 고를 때보다 ')+ '주 '+gap+'회 더 가능해요. '+names[first]+' → '+labels[more.stops[first].b]+' '+more.stops[first].m+'m':ext?'2분 더 걸으면 주 '+ext+'회 더 가능해요.':count===sum()?'선택한 업종까지 '+limit+'분 안에 걸어갈 수 있어요.':'역을 바꾸거나 매장 선택 조건을 조정해 보세요.';
 $('story').textContent=sum()?story:'주간 횟수를 한 가지 이상 골라 주세요.';
 if(!live&&sum())$('story').textContent='측정 자료가 없어 지도와 취향 조건으로만 비교해요.';
 if(gap) $('story').insertAdjacentHTML('beforeend','<button id="trade">'+(topOnly?'대체 허용':'최다 언급만 비교')+' →</button>');
 if($('trade'))$('trade').onclick=()=>{beforeTry=null;selected=current.p.title;topOnly=!topOnly;render()};
 $('results').innerHTML=stops.map((s,i)=>!f[i]?'':'<button class="result" data-store="'+i+'">'+badge(i)+'<span>'+ (s?labels[s.b]:'매장 미확인')+'<small>'+names[i]+(s?' · '+s.m+'m':'')+'</small></span>'+(s?'<em class="'+(s.m>limit*75?'miss':'')+'">'+Math.ceil(s.m/75)+'분 ›</em>':'')+'</button>').join('');
 if(!count&&sum()&&!gap)$('story').textContent='조건 안에 확인된 방문이 없어요. 걷는 시간을 늘리거나 체인 지정을 풀어 보세요.';
 let da=p.opts.find(o=>o.b==='ダイソー');$('shopNear').innerHTML=p.title+'역 · '+(da?link('https://www.openstreetmap.org/'+da.ref,'다이소 후보 '+da.m+'m'):'가까운 다이소 미확인')+'<br>용도가 비슷한 상품 예시입니다.<br>규격과 매장 재고는 다를 수 있어요.';
 const warnings=[];
 const groups=new Set(p.opts.map(s=>s.g));
 if(groups.size<4)warnings.push('확인된 업종 '+groups.size+'/4 · 자료가 없는 업종은 방문 수에 포함되지 않아요.');
 if(stops.some((s,i)=>f[i]&&s&&s.detour>=2.2&&s.m>180))warnings.push('우회가 긴 경로가 있어요. 실제 통행로를 확인하세요.');
 if(p.edge<limit*75)warnings.push('조사 경계와 가까워 일부 매장이 빠질 수 있어요.');
 if(p.gap>35||stops.some((s,i)=>f[i]&&s?.offset>35))warnings.push('건물과 보행로 연결 거리가 길어 실제 출입구를 확인하세요.');
 $('warning').textContent=warnings.join(' ');
 $('results').querySelectorAll('[data-store]').forEach(b=>{
  const i=+b.dataset.store,s=stops[i];
  const item=document.createElement('div');item.className='stop';
  b.replaceWith(item);item.append(b);if(s&&(why[i].length||!knownDrink(i,s.b)))item.insertAdjacentHTML('beforeend','<small>'+explain(i,s.b)+'</small>');
  if(s)item.insertAdjacentHTML('beforeend','<div class="actions">'+link(pano(s.ll),'거리뷰')+link(walk(p,s),'길찾기')+'</div>');
  if(s&&window.BRANCHES[s.ref])item.insertAdjacentHTML('beforeend','<small>'+link(window.BRANCHES[s.ref][1],s.ref==='node/2391066033'?'지하 1층 · 공식 시간':'1층 · 공식 시간')+'</small>');
  if(s?.door)item.insertAdjacentHTML('beforeend','<button class="via" data-via="'+i+'">'+esc(gateLabel(s.door))+'부터 약 '+s.door.m+'m ›</button>');
  item.insertAdjacentHTML('beforeend',live?'<small>'+link(questionURL('ja',i),'GenRank.com · '+genQuestion('ja',i))+' · <time>'+esc(live.ja.list[i].week)+'</time></small>':'<small>AI 측정 자료 없음 · 거리와 메뉴만 비교해요.</small>');
 });
 personal();alternatives();remember();$('stayRoute').hidden=true;drawStays();atlas.paint(current,f,limit);
}
$('anotherStation').onclick=()=>{
 $('search').focus({preventScroll:true});$('search').select();
 $('search').scrollIntoView({block:'center',behavior:'instant'});
};
const modal=$('modal');
function show(title,body){$('modalBody').innerHTML='<h2 id="heading">'+esc(title)+'</h2>'+body;modal.scrollTop=0;if(!modal.open)modal.showModal()}
function info(i,store=false){
 const s=current.stops[i],e=live?.ko.list[i],j=live?.ja.list[i];
 const mo=e?Object.entries(e.mentions).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([b,c])=>esc(b)+' '+c+'/'+e.models).join(', '):'';
 let body=store&&s?'<div class="tour">'+link(pano(s.ll),'매장 주변 거리뷰')+link(walk(current.p,s),'역에서 걷기')+'</div><small>가장 가까운 촬영 위치가 열려요. 실내·다른 도로가 보이거나 사진이 없을 수 있어요.</small>'+'<p>'+esc(s.name)+' · 약 '+s.m+'m<br>'+link('https://www.openstreetmap.org/'+s.ref,'지도에서 점포 확인')+' · '+(window.BRANCHES[s.ref]?'공식 정보 확인 가능':'영업시간 미확인')+'</p>':'';
 if(s)body+='<p>'+explain(i,s.b)+measurement(i,s.b)+'</p>'+decisionTrace(i,s);
 if(s&&store&&window.BRANCHES[s.ref]){
  const [note,src]=window.BRANCHES[s.ref];body+='<p>'+esc(note)+'<br>'+link(src,'공식 영업시간·휴무 확인')+'</p>';
 }
 if(current.p.jp==='西新宿')body+='<p>'+link('https://www.tokyometro.jp/station/nishi-shinjuku/index.html','도쿄메트로 출구 안내')+'</p>';
 if(s&&store)body+='<p class="quiet">OSM 조사 2026.12.29 · 역 연결 '+current.p.gap+'m · 점포 연결 '+s.offset+'m'+(s.floor?' · '+esc(s.floor):'')+'<br>두 연결 구간은 입구와 보행로 사이의 직선 추정치예요. 현장 영업 여부와 접근로를 확인하세요.</p>';
 if(s?.door)body+='<p>'+link('https://www.openstreetmap.org/'+s.door.ref,esc(s.door.code)+' 출구 후보')+' · 지상부터 약 '+s.door.m+'m <button data-via="'+i+'">경로 보기</button><br><small>역 내부 이동은 제외했어요. 출구의 운영 시간과 이용 노선은 현장에서 확인하세요.</small></p>';
 if(s)body+='<p>'+sources(s.b)+'</p>'+(!i&&orderText(s.b)?'<p class="jp" lang="ja">'+orderText(s.b)+'</p>':'');
 body+='<button data-taste="'+i+'">내 단골과 비슷한 점 고르기 →</button>';
 body+='<p>'+link(questionURL('ko',i),genQuestion('ko',i))+' → '+link(questionURL('ja',i),genQuestion('ja',i))+'</p><p>'+ (e?'한국 '+esc(e.week)+' · '+mo+'<br>일본 '+esc(j.week)+' · 응답 AI별 언급 수를 자체 집계했어요.':'측정 자료가 없어 매장과 거리만 확인할 수 있어요.')+'</p><p>한일 질문 범위가 다를 수 있어요. 방문할 체인을 하나만 고르면 해당 분야에 우선 적용돼요.</p>';
 body+=btn('lock','','자동 추천',!locks[i])+choices[i].map(c=>btn('lock',c.b,labels[c.b]+' · '+(live?c.v+'/'+j.models:'거리 비교'),locks[i]===c.b)).join('');
 body+='<p><a href="category-'+i+'.html">체인별로 가까운 역 더 보기 →</a></p>';
 show(names[i]+' 매장 선택',body+'<p class="quiet">출처: GenRank.com · 미확인 매장은 추천에서 제외합니다.</p>');modal.dataset.g=i;
}
function download(name,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+txt],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
const goods=[['주방 스펀지','キッチンスポンジ（ソフト、8個）','4550480269085'],['냉동 지퍼백','フリーザーバッグ（Wチャック付、M、13枚）','4550480315119'],['주방세제','台所用洗剤コンパクト','4549131597080']];
$('items').innerHTML=goods.map(([k,j,n],i)=>'<div class="cartitem"><input id="item'+i+'" type="checkbox" checked><label for="item'+i+'">'+k+'<small>'+j+'</small></label>'+link('https://jp.daisonet.com/products/'+n,'일본 상품 확인')+'</div>').join('');
function cart(){return goods.filter((_,i)=>$('item'+i).checked).map(([k,j,n])=>j+' · JAN '+n)}
$('card').onclick=()=>show('쇼핑 메모',cart().length?'<p class="jp">この商品はありますか？</p>'+cart().map(s=>'<p>'+s+'</p>').join('')+'<button class="solid" id="saveJa">일본어 목록 저장 ↓</button>':'상품을 먼저 골라 주세요.');
$('save').onclick=()=>download('생활번역기-'+current.p.title+'.txt',[city+' '+current.p.title+'역 · 편도 '+limit+'분 안에 주 '+current.count+'/'+sum()+'회',...current.stops.map((s,i)=>!f[i]?'':(origin[i]||names[i])+' 주 '+f[i]+(why[i].length?' · '+why[i].map(k=>reasons[i][k]).join(', ')+' ':'')+'회 '+(!i&&s?drinks[drink]+' '+orderText(s.b)+' ':'')+(s?labels[s.b]+' '+s.b+' '+s.m+'m '+(s.door?' 출구 후보 '+s.door.code+' '+s.door.m+'m '+walk({center:s.door.ll},s)+' ':'')+s.name+' '+explain(i,s.b)+' '+fact(s.b)[1]+' '+fact(s.b)[2]+' 거리뷰 '+pano(s.ll)+' 길찾기 '+walk(current.p,s)+' https://www.openstreetmap.org/'+s.ref:'매장 미확인')+' '+genQuestion('ja',i)+' '+questionURL('ja',i)),'지점 영업과 재고는 미확인, 역 대표점 기준 추정치','출처: GenRank.com 일본 '+(live?live.ja.run:'측정 자료 없음')+' / © OpenStreetMap contributors https://www.openstreetmap.org/copyright','この商品はありますか？',...cart()].join('\n'));
$('about').onclick=()=>show('이 숫자를 읽는 법','<p>'+originLinks(activeHabit)+'</p>'+sourceNote()+'<p>생활 항목을 눌러 한일 질문과 일본 후보를 확인하세요. '+(live?'API에서 확인한 일본 후보 중 지도 별칭을 연결한 체인만 사용합니다. 공동 최다 언급은 모두 포함해요.  취향 조건은 우선순위이며 필수 조건은 아니에요. 별칭이 여러 개면 가장 큰 단일 표기 언급 수를 사용해요.':'이 버전은 사람이 확인한 공개 질문 표본입니다. 실제 API 연결은 Connect-GenRank.cmd에서 진행합니다.')+'</p><h3>거리 기준</h3><p>역 대표 위치에서 매장까지 보행로 표본을 따라 분당 75m로 계산합니다. 거리 기준을 충족하는 방문 횟수를 합산합니다. 각 방문은 독립적이며 신호 대기, 건물 출입구와 층간 이동을 반영하지 못합니다. 1,400m 밖이나 지도 누락은 미확인 처리합니다.</p><p>지도 기준 2026.12.29 · 대표 역 주변 51개 구역을 조사했습니다. 출구 경로는 역과 연결된 번호 표기 출입구 중 짧은 경로를 별도로 계산한 값으로, 역 내부 이동은 제외합니다. 수집 범위와 도로의 연결 상태에 따라 비교 결과가 달라집니다. 실제 길 찾기용이 아닙니다.</p><p>© OpenStreetMap contributors · <a href="geo.js" download>가공 데이터 받기</a> · '+link('https://www.openstreetmap.org/copyright','ODbL')+'</p>');
$('top').onchange=()=>{beforeTry=null;topOnly=$('top').checked;render()};
$('reset').onclick=()=>{beforeTry=null;activeHabit=0;city=cities[0];limit=5;topOnly=false;f=[5,3,1,1];locks.fill('');readTaste(new URLSearchParams('o=메가커피|||&w=02...'));$('clearStays').click();selected='';goods.forEach((_,i)=>$('item'+i).checked=true);render()};
document.addEventListener('click',ev=>{
 const target=ev.target.closest('button,[data-store]');if(!target)return;let d=target.dataset;
 if('try'in d||'undo'in d)return tryCondition(target);
 if('explain'in d)return $('evidenceBtn')?.click();
 if(['step','min','preset','city','pick','lock','quick','attribute','habit'].some(k=>k in d))beforeTry=null;
 if('via'in d){modal.close();return atlas.exitView(+d.via)}
 if('taste'in d)return chooseTaste(+d.taste);
 if('info' in d)return info(+d.info);
 if('store' in d)return info(+d.store,true);
 if(target.id==='saveJa')return download('shopping-ja.txt',['この商品はありますか？',...cart()].join('\n'));
 if('step'in d)f[d.step]=Math.max(0,Math.min(7,f[d.step]+Number(d.d)));
 else if('min'in d)limit=+d.min;
 else if('city'in d){modal.close();city=cities[d.city]}
 else if('preset'in d)f=[...modes[d.preset]];
 else if('lock'in d){locks[modal.dataset.g]=d.lock;modal.close()}
 else if('pick'in d){selected=ranking[d.pick].p.title;render();$('station').tabIndex=-1;$('station').focus({preventScroll:true});document.querySelector('.mapbox').scrollIntoView({block:'start'});return}
 else return;
 if('city'in d)selected='';
 render();

 if('step'in d)document.querySelector('[data-step="'+d.step+'"][data-d="'+d.d+'"]')?.focus({preventScroll:true});
});
try{
 const mealLink=new URLSearchParams(location.hash.slice(1)).get('dine')==='1';
 initStays();launch();startJourney();$('staticResult')?.remove();
 if(mealLink){openDinner();$('onlyHere').click()}
}catch(error){
 $('status').innerHTML='화면을 불러오지 못했어요. 새로고침하거나 <a href="stations.html">역별 가이드</a>를 이용하세요.';
 throw error;
}
