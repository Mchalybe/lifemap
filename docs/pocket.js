/* Store only public station and OSM references. Never serialize URLs, user input or keys. */
const pocket=(()=>{
 const $=id=>document.getElementById(id);
 const key='life:places:v1';
 const book=new Map();
 const code=(p,s)=>p.title+'|'+s.ref;
 for(const p of window.GEO.plots)for(const s of [...p.opts,...(window.MEALS?.[p.title]||[])])book.set(code(p,s),{p,s});
 const savedExits=new Map();
 const routeFor=(p,s)=>s.door||window.MEAL_EXITS?.[p.title]?.[s.ref];
 const parse=value=>{
  const data=JSON.parse(value||'[]');
  savedExits.clear();
  if(!Array.isArray(data))return [];
  const places=new Set();
  for(const entry of data){
   const id=Array.isArray(entry)?entry[0]:entry;
   if(!book.has(id))continue;
   places.add(id);
   const {p,s}=book.get(id),d=routeFor(p,s);
   if(d&&Array.isArray(entry)&&d.ref===entry[1])savedExits.set(id,d);
  }
  return [...places];
 };
 let ids=[],temporary=false;
 try{
  ids=parse(localStorage.getItem(key));
 }catch{temporary=true}
 const icon='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" fill="none"/></svg>';
 function refresh(){
  $('pocketOpen').innerHTML=icon+'저장'+(ids.length?' '+ids.length:'');
  for(const b of document.querySelectorAll('[data-place]')){
   const on=ids.includes(b.dataset.place);
   b.innerHTML=icon+(on?'저장됨':'저장');
   b.setAttribute('aria-pressed',on);
  }
 }
 function toggle(id,door){
  if(!book.has(id))return;
  if(ids.includes(id)){ids=ids.filter(x=>x!==id);savedExits.delete(id)}
  else{ids.unshift(id);if(door)savedExits.set(id,door)}
  try{localStorage.setItem(key,JSON.stringify(ids.map(x=>savedExits.has(x)?[x,savedExits.get(x).ref]:x)));temporary=false}catch{temporary=true}
  refresh();
 }
 function button(p,s){
  const b=document.createElement('button');b.className='savePlace';b.dataset.place=code(p,s);
  b.onclick=()=>{
   toggle(b.dataset.place,b.routeDoor);
   const el=b.closest('.tripCard')?.querySelector('.savedState');
   if(el)el.textContent=temporary?'저장 공간을 사용할 수 없어 이 화면에서만 유지돼요.':ids.includes(b.dataset.place)?'이 기기의 저장 목록에 추가했어요.':'저장 목록에서 뺐어요.';
  };
  return b;
 }
 const label=s=>s.g===4?diningMenus[s.b]?.[0]||s.b:labels[s.b]||s.b;
 function card(p,s,name,context=''){
  const box=document.createElement('section');box.className='tripCard';
  box.innerHTML='<div class="tripLine"><span class="tripIcon">'+aisle(s.g)+'</span><div><h3>'+esc(name)+'</h3><span>'+esc(p.title)+'역 · '+esc(approach(p,s))+'</span></div></div>'+
    (context?'<div class="matches">'+context+'</div>':'')+'<div class="savedState" role="status"></div>';
  box.firstChild.append(button(p,s));return box;
 }
 function hero(i,s,brand,traits,hits){
  const p=current.p,root=$('translated');root.replaceChildren();
  if(!s){root.textContent=brand+'에 맞는 매장이 없어요. 다른 역이나 조건을 골라 보세요.';return}
  const rows=traits.map((t,k)=>{
   const cls=t.startsWith('✓')?'match':'unknown';
   if($('habitLens').hidden)return '<span class="'+cls+'">'+esc(t)+'</span>';
   return '<button type="button" class="lensJump '+cls+'" data-lensjump="'+k+'" aria-label="'+esc(t)+' 기준으로 다른 역 비교">'+esc(t)+' ↘</button>';
  });
  if(s.m>limit*75)rows.unshift('<span class="unknown">도보 한도 초과</span>');
  const body=rows.slice(0,2).join('')+(rows.length>2?'<button class="allTraits">+'+(rows.length-2)+' 더 보기</button>':'');
  const box=card(p,s,labels[s.b],body);
  box.addEventListener('click',e=>{
   const jump=e.target.closest('[data-lensjump]');if(!jump)return;
   const key=$('habitLens').querySelector('[data-lenskey="'+jump.dataset.lensjump+'"]');
   if(!key)return;
   key.click();key.focus({preventScroll:true});
   $('habitLens').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  const more=box.querySelector('.allTraits');
  if(more)more.onclick=()=>{box.querySelector('.matches').innerHTML=rows.join('')};
  const title=box.querySelector('h3');
  title.innerHTML='<span class="fromBrand">'+esc(brand)+' → </span>'+esc(labels[s.b]);
  const actions=document.createElement('div');actions.className='tripActions';
  actions.innerHTML='<button id="directMap">지도에서 보기 <span>↗</span></button><button id="seeFit">'+(traits.length?hits+'/'+traits.length+' 일치':'추천 근거')+' ›</button>';
  box.append(actions);root.append(box);refresh();
  if(s.door||gateChoices(p).length){
   const quick=document.createElement('button');quick.className='startCompare';
   quick.textContent=!s.door?'내 출구에서 가까운 매장 비교 ›':gateLabel(s.door)+(s.door.unnamed?'':' 후보')+'에서 가까운 매장 비교 ›';
   quick.onclick=()=>compareDeparture(p,i,s.door);box.append(quick);
  }
  $('directMap').onclick=()=>atlas.meal(p,s,labels[s.b],()=>info(i,true),true,'solo');
  $('seeFit').onclick=()=>info(i,true);
 }
 function showAddress(p,s,departure){
  const pass=document.createElement('dialog');
  pass.id='addressPass';pass.setAttribute('aria-labelledby','signTitle');
  pass.innerHTML='<form method="dialog"><button aria-label="일본어 안내 닫기">닫기 ×</button></form><p id="signTitle">길을 물을 때 보여주세요</p><section lang="ja"><div>すみません、</div><strong>'+esc(s.name||s.b)+'</strong><div>へはどう行けばいいですか？</div><p>'+esc(p.jp)+'駅 周辺</p></section><p>실례합니다. 이 가게로 가려면 어떻게 가야 하나요?</p>';
  document.body.append(pass);pass.onclose=()=>pass.remove();pass.showModal();
  window.addRouteTicket?.(pass,p,s,departure);
 }
 function dock(p,s,name,open,kind,door,fromExit,display,pick){
  const panel=$('viaNote');panel.replaceChildren();
  const box=card(p,s,name);
  const routeOrigin=fromExit?{center:door.ll}:p;
  const line=box.querySelector('.tripLine>div>span');
  if(door){
   const tabs=document.createElement('div');tabs.className='fromWhere';
   tabs.innerHTML=btn('departure',0,'역 대표점 · '+s.m+'m',!fromExit)+btn('departure',1,esc(gateLabel(door))+' · '+door.m+'m',fromExit);
   tabs.onclick=e=>{
    const b=e.target.closest('[data-departure]');if(!b)return;
    if(b.getAttribute('aria-pressed')==='true')return;
    display(b.dataset.departure==='1');
    panel.querySelector('[aria-pressed="true"][data-departure]').focus({preventScroll:true});
   };
   box.prepend(tabs);
   if(fromExit)box.querySelector('.savePlace').routeDoor=door;
   if(door.manual||door.temporary)box.querySelector('.savePlace').hidden=true;
   if(fromExit)line.textContent=p.title+(door.manual?'역 · 지정점부터 약 ':'역 · 출구부터 약 ')+Math.max(1,Math.ceil(door.m/75))+'분';
  }else if(!reviewed(p,s)?.indoor)line.textContent=p.title+'역 대표점 · '+approach(p,s);
  const startGap=fromExit?door.offset:p.gap;
  if(typeof shopCheck==="function"&&p.title&&s.ref&&!p.stay){
   const visit=document.createElement('button');
   visit.type='button';visit.textContent='영업시간 · 출구 확인';
   visit.onclick=()=>window.shopCheck(p.title,s.b,s.ref);
   box.append(visit);
  }
  const caveats=[walkDescription(p,s,fromExit?door:null)];
  if(fromExit)caveats.push(door.manual?'직접 지정 · 저장 안 됨':'역 내부 이동 제외');
  if(fromExit&&door.temporary)caveats.push('이번 지도에서만 사용');
  if(fromExit&&door.unnamed)caveats.push('방향은 추정');
  if(fromExit&&door.proof==='rail')caveats.push('역 연결 추정');
  if(startGap>25)caveats.push('출발부 '+startGap+'m 추정');
  if(s.offset>25)caveats.push('매장 앞 '+s.offset+'m 추정');
  if(!reviewed(p,s)&&(fromExit?door.detour:s.detour)>2.2&&(fromExit?door.m:s.m)>180)caveats.push('우회 가능');
  if(caveats.length){
   const detail=document.createElement('div');detail.className='walkCaution';detail.textContent=caveats.join(' · ');box.append(detail);
  }
  const detail=document.createElement('button');detail.className='localName';
  detail.innerHTML='<span lang="ja">'+esc(s.name||s.b)+'</span><b>일본어 크게</b>';
  if(window.addRouteTicket)detail.lastChild.textContent='일본어 · 길카드';
  detail.onclick=()=>showAddress(p,s,fromExit?door:null);
  box.append(detail);
  const warning=reviewed(p,s);
  if(warning){const note=document.createElement('div');note.className='routeHint';note.textContent=warning.note;box.append(note)}
  const actions=document.createElement('div');actions.className='tripActions';
  actions.innerHTML='<button class="routeReturn">'+({morning:'주문·저장',lens:'취향별 역',same:'출발점 비교',pair:'둘의 조건',solo:'추천 근거',saved:'저장 목록',meal:'메뉴 보기'}[kind])+'</button>'+link(pano(s.ll),'거리뷰')+link(walk(routeOrigin,s),'길찾기');
  if(kind==='pair')actions.firstChild.id='pairBack';
  actions.firstChild.onclick=open;
  box.append(actions);
  if(kind==='same')actions.firstChild.id='sameStart';
  else if(kind!=='morning'&&fromExit&&s.g<4){
   const compare=document.createElement('button');
   compare.id='sameStart';compare.textContent='여기서 다른 '+['카페','편의점','생활잡화점','뷰티숍'][s.g]+'까지 비교하기 →';
   compare.onclick=()=>compareDeparture(p,s.g,door);
   box.append(compare);
  }
  box.append(departureInfo(p,s,door,fromExit,pick,d=>display(true,d)));panel.append(box);panel.scrollTop=0;refresh();
 }
 function list(){
  show('저장한 곳','<div id="places"></div>');
  const root=$('places');
  const help=document.createElement('p');help.textContent=temporary?'이번 화면에서만 유지돼요.':'이 기기에 저장돼요. 일본어 지점명을 눌러 복사하세요.';root.append(help);
  if(!ids.length){
   const empty=document.createElement('div');empty.className='emptyTrip';
   empty.innerHTML=icon+'<h3>여행 중 다시 찾고 싶은 곳을 담아 보세요.</h3><p>추천 카드나 지도에서 저장을 누르면 여기서 다시 열 수 있어요.</p><button>추천으로 돌아가기</button>';
   empty.querySelector('button').onclick=()=>{modal.close();$('translated').scrollIntoView({block:'center'})};
   root.append(empty);return;
  }
  const filter=document.createElement('input');
  if(ids.length>=3){
   filter.id='tripSearch';filter.type='search';filter.placeholder='저장한 역이나 가게 검색';filter.autocomplete='off';filter.setAttribute('aria-label',filter.placeholder);
   const count=document.createElement('div');count.setAttribute('role','status');count.className='tripCount';
   root.append(filter,count);
   const norm=v=>v.normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
   filter.oninput=()=>{
    let total=0;
    for(const el of root.querySelectorAll('.tripCard')){
     el.hidden=!norm(el.dataset.match).includes(norm(filter.value));
     if(!el.hidden)total++;
    }
    count.textContent=total?'검색 결과 '+total+'곳':'일치하는 곳이 없어요. 역명이나 브랜드로 다시 찾아보세요.';
   };
  }
  for(const id of ids){
   const {p,s}=book.get(id),box=card(p,s,label(s));
   box.dataset.match=[p.city,p.title+'역',p.jp+'駅',label(s),s.name,s.b].join(' ');
   const d=savedExits.get(id);
   if(d)box.querySelector('.tripLine>div>span').textContent=p.title+'역 '+gateLabel(d)+' · '+d.m+'m';
   const btn=box.querySelector('.savePlace');
   btn.onclick=()=>{toggle(id);box.replaceChildren();const undo=document.createElement('button');undo.className='undoTrip';undo.textContent=label(s)+' 삭제 취소 ↶';undo.onclick=()=>{toggle(id,d);list()};box.append(undo);undo.focus({preventScroll:true})};
   const actions=document.createElement('div');actions.className='tripActions';
   actions.innerHTML='<button>지도 보기</button>'+link(pano(s.ll),'거리뷰')+link(walk(d?{center:d.ll}:p,s),'길찾기');
   actions.firstChild.onclick=()=>{modal.close();atlas.meal(p,s,label(s),()=>{$('expand').click();list()},true,'saved',!!d)};
   const copy=document.createElement('button');copy.className='copyTrip';copy.lang='ja';
   const text=p.jp+'駅'+(d&&!d.unnamed?' '+d.code+(/口/.test(d.code)?'':'出口'):'')+' → '+(s.name||s.b);
   copy.textContent=text+' ⧉';
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);copy.textContent='복사했어요 ✓';setTimeout(()=>copy.textContent=text+' ⧉',1500)}catch{copy.textContent=text;const r=document.createRange();r.selectNodeContents(copy);window.getSelection().removeAllRanges();window.getSelection().addRange(r);box.querySelector('.savedState').textContent='선택한 글자를 복사해 주세요.'}};
   box.append(copy,actions);root.append(box);
  }
  refresh();
 }
 window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  try{ids=parse(localStorage.getItem(key));temporary=false}catch{return}
  refresh();
  if(document.getElementById('modal').open&&$('places')){
   const query=$('tripSearch')?.value;
   list();if(query&&$('tripSearch')){$('tripSearch').value=query;$('tripSearch').oninput()}
  }
 });
 $('pocketOpen').onclick=list;
 refresh();
 return {hero,dock};
})();
new ResizeObserver(()=>{const stage=document.getElementById('stage');if(stage.classList.contains('hasTicket'))stage.style.setProperty('--ticket',document.getElementById('viaNote').offsetHeight+'px')}).observe(document.getElementById('viaNote'));
