function routineRank(stations,people,meals={},reviews={},applies=()=>true){
 if(!people.length||people.some(p=>!p.items.length))return [];
 return stations.map(s=>{
  const shops=new Map(),r=reviews?.[s.title];
  for(const t of [...(s.opts||[]),...(meals?.[s.title]||[])]){
   if(!t?.ref||!Number.isFinite(t.m)||t.m<=0||(r?.ref===t.ref&&r.indoor))continue;
   if(!shops.has(t.b)||shops.get(t.b)>t.m)shops.set(t.b,t.m);
  }
  const rows=people.map(p=>{
   const lines=p.items.map(product=>{
    const m=shops.get(product.brand),min=m?Math.ceil(m/75):null,valid=applies(product,s);
    return {product,min,valid,ok:valid&&!!min&&min<=p.walk};
   });
   const hits=lines.filter(l=>l.ok).length;
   return {lines,hits,share:hits/lines.length};
  });
  const lines=rows.flatMap(r=>r.lines);
  return {s,rows,floor:Math.min(...rows.map(r=>r.share)),avg:rows.reduce((n,r)=>n+r.share,0)/rows.length,
   missing:lines.filter(l=>!l.valid||!l.min).length,minutes:lines.reduce((n,l)=>n+(l.min||0),0)};
 }).sort((a,b)=>b.floor-a.floor||b.avg-a.avg||a.missing-b.missing||a.minutes-b.minutes||a.s.title.localeCompare(b.s.title,'ko'));
}
function routineRestore(raw,products){
 if(!Array.isArray(raw)||!raw.length||raw.length>4)return null;
 const rows=[];
 for(const p of raw){
  if(!Number.isInteger(p?.walk)||p.walk<1||p.walk>30||!Array.isArray(p.items)||!p.items.length||p.items.length>8)return null;
  const items=p.items.map(x=>products.find(t=>t.brand===x?.brand&&t.name===x?.name));
  if(items.some(x=>!x)||new Set(items).size!==items.length)return null;
  rows.push({walk:p.walk,items});
 }
 return rows;
}
function planProfiles(openBudget){
 const root=document.getElementById('myRoutine');
 if(!root||root.dataset.routineReady)return;
 const stations=window.GEO?.plots||[],products=[...(window.foodPrices||[]),...(window.lifePrices||[])].filter(p=>p?.brand&&p.name&&Number.isInteger(p.yen)&&p.yen>0);
 if(!products.length||!stations.length){root.textContent='상품 또는 역 정보를 불러오지 못했어요. 새로고침해 주세요.';return}
 root.dataset.routineReady='1';
 const E=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const groups={coffee:'커피',iced:'아이스',soy:'두유',breakfast:'아침',snack:'간식',water:'물',dessert:'디저트',meal:'식사',daily:'생활잡화',beauty:'뷰티'};
 const el=id=>root.querySelector('#rp'+id),key='lifemap:routine:v1';
 const option=(v,t)=>'<option value="'+E(v)+'">'+E(t)+'</option>';
 const label=i=>i?'동행 '+i:'나';
 const btn=(action,text,id='',attrs='')=>'<button type="button" data-do="'+action+'" data-id="'+id+'" '+attrs+'>'+E(text)+'</button>';
 const people=Array.from({length:4},()=>({walk:6,items:[]}));
 let count=1,active=0,limit=6,info='',pair=[];
 try{
  const raw=localStorage.getItem(key);
  if(raw){
   const saved=routineRestore(JSON.parse(raw),products);
   if(saved){people.splice(0,saved.length,...saved);count=saved.length;info='저장한 선택을 불러왔어요.'}
   else info='상품 정보가 달라 저장한 선택을 복원할 수 없어요.';
  }
 }catch{info='저장한 선택을 읽을 수 없어요. 이 화면에서 계속 사용할 수 있어요.'}
 root.innerHTML='<h2>우리 모두에게 맞는 역</h2><p>각자 원하는 상품 1~8개와 걸을 시간을 골라 보세요.</p>'+
 '<div class="rpFields"><label>여행 인원<select id="rpPeople">'+people.map((_,i)=>option(i+1,i?i+1+'명':'나 혼자')).join('')+'</select></label>'+
 '<label>지역<select id="rpCity">'+option('','일본 전체')+[...new Set(stations.map(s=>s.city))].sort((a,b)=>a.localeCompare(b,'ko')).map(c=>option(c,c)).join('')+'</select></label></div>'+
 '<div class="rpTabs" id="rpTabs"></div><label>역에서 편도 최대 <select id="rpWalk">'+Array.from({length:30},(_,i)=>option(i+1,(i+1)+'분')).join('')+'</select></label>'+
 '<div class="rpPicks" id="rpPicks"></div><div class="rpActions" id="rpQuick" aria-live="polite"></div><div class="rpFields"><label>상품 찾기<input type="search" id="rpSearch" placeholder="예: 압축팩, コーヒー"></label>'+
 '<label>분류<select id="rpCategory">'+option('','전체 상품')+[...new Set(products.map(p=>p.group))].map(g=>option(g,groups[g]||g)).join('')+'</select></label></div>'+
 '<div class="rpActions">'+btn('save','이 기기에 저장')+btn('clear','저장 기록 삭제')+'</div>'+
 '<small>상품과 도보 한도만 기기에 저장해요. 기록을 지워도 지금 화면의 선택은 유지돼요.</small><p role="status" id="rpStatus"></p>'+
 '<div class="rpProducts" id="rpProducts"></div><div id="rpResults" tabindex="-1"></div>';
 el('People').value=count;
 const notify=t=>{el('Status').textContent=t};
 notify(info);
 const norm=t=>t.normalize('NFKC').toLowerCase().replace(/\s/g,'');
 const ko=b=>(typeof labels!=='undefined'&&labels[b])||(typeof diningMenus!=='undefined'&&diningMenus[b]?.[0])||b;
 const index=products.map(p=>norm([p.name,p.ja,p.brand,ko(p.brand),groups[p.group]].join(' ')));
 const mapped=new Set(stations.flatMap(s=>[...(s.opts||[]),...(window.MEALS?.[s.title]||[])]
  .filter(t=>t?.ref&&Number.isFinite(t.m)&&t.m>0&&!(window.routeReview?.[s.title]?.ref===t.ref&&window.routeReview[s.title].indoor)).map(t=>t.b)));
 function explore(){
  const q=norm(el('Search').value),g=el('Category').value,items=people[active].items;
  const ids=products.map((_,i)=>i).filter(i=>(!g||products[i].group===g)&&index[i].includes(q));
  el('Products').innerHTML=ids.slice(0,limit).map(i=>{
   const p=products[i],on=items.includes(p);
   const link=/^https:\/\//.test(p.url)?'<a target="_blank" rel="noopener noreferrer" href="'+E(p.url)+'">공식 가격 ↗</a>':'';
   return '<article><strong>'+E(ko(p.brand))+' · '+E(p.name)+' · '+p.yen.toLocaleString('ko-KR')+'엔</strong><p>'+E(p.brand)+' · '+E(p.ja||'')+'</p><small>'+E(p.note||'')+' '+E(p.checked||'')+' '+link+'</small>'+
    (window.stockCheck?.(p)||'')+
    (mapped.has(p.brand)?'':'<p class="rpMiss">지도에 매장 정보 없음 · 가격 참고용</p>')+
    btn('toggle',on?'선택 해제':'+ 담기',i,'aria-label="'+E(p.name+(on?' 선택 해제':' 담기'))+'" aria-pressed="'+on+'"')+'</article>';
  }).join('')+(ids.length>limit?btn('more','상품 더 보기 · '+(ids.length-limit)+'개 남음'):!ids.length?'<p>검색된 상품이 없어요.</p>'+btn('reset','검색 초기화'):'');
 }
 const party=()=>people.slice(0,count);
 function rank(){
  const out=el('Results'),city=el('City').value;
  const rows=routineRank(stations.filter(s=>!city||city===s.city),party(),window.MEALS,window.routeReview,window.priceApplies)
   .filter(r=>r.rows.some(row=>row.lines.some(l=>l.valid&&l.min)));
  pair=rows.slice(0,3).map(r=>r.s.title);
  const empty=party().findIndex(p=>!p.items.length);
  el('Quick').innerHTML=empty>=0?(active===empty?'':btn('person',label(empty)+'의 상품 고르기',empty)):rows.length?
   btn('jump',rows[0].s.title+' · 최저 '+Math.floor(100*rows[0].floor)+'% · 추천 역 보기'):'이 지역에 비교 가능한 매장이 없어요.';
  if(empty>=0){out.innerHTML=btn('person',label(empty)+'의 상품을 골라 주세요',empty);return}
  if(!rows.length){out.textContent='이 지역에서 선택한 상품의 가격과 매장 위치를 함께 확인할 수 없어요. 지역이나 상품을 바꿔 보세요.';return}
  const card=(r,i)=>'<article><h3>'+E(r.s.city+' · '+r.s.title)+' · 최저 충족률 '+Math.floor(100*r.floor)+'%</h3>'+
   r.rows.map((row,j)=>'<details '+(!i?'open':'')+'><summary>'+label(j)+' · '+people[j].walk+'분 이내 '+row.hits+'/'+row.lines.length+'개</summary>'+
    row.lines.map(l=>{
     const msg=!l.valid?'이 지역 가격 미확인':!l.min?'지도에 매장 정보 없음':l.min+'분'+(l.ok?'':' · '+(l.min-people[j].walk)+'분 초과');
     return '<p class="'+(l.ok?'rpHit':'rpMiss')+'">'+E(ko(l.product.brand)+' · '+l.product.name)+' · '+msg+
      (l.min&&typeof window.shopCheck==='function'?btn('shop','매장 보기',products.indexOf(l.product),'data-rank="'+i+'"'):'')+'</p>';
    }).join('')+'</details>').join('')+'</article>';
  out.innerHTML='<h3>'+ (rows[0].floor===1?'모두의 조건을 충족하는 역이 있어요':'모든 조건을 충족하는 역이 없어 가까운 대안을 골랐어요')+'</h3>'+
   '<p>가장 낮은 개인별 충족률을 먼저 높이고, 같으면 평균 충족률을 비교해요. 역에서 각 브랜드까지 편도 추정치(분당 75m)이며 매장별 재고와 영업은 별도 확인이 필요해요.</p>'+
   '<div class="rpRanks">'+rows.slice(0,3).map(card).join('')+'</div>'+
   (typeof openBudget==='function'?'<div class="rpActions">'+(pair.length>=2?btn('pair','상위 두 역 · '+count+'명으로 숙소 비교 교체'):'')+
    '<p>내 상품만 공통 장바구니에 담으면 기존 품목이 교체돼요. 숙소 계산에선 모든 인원에게 같은 품목을 적용해요.</p>'+btn('basket','내 상품으로 '+count+'명 공통 장바구니 교체')+'</div>':'');
 }
 function paint(){
  el('Walk').value=people[active].walk;
  el('Tabs').innerHTML=party().map((p,i)=>btn('person',label(i)+' · '+p.items.length+'/8',i,'aria-pressed="'+(i===active)+'"')).join('');
  el('Picks').innerHTML=people[active].items.map(p=>btn('remove',ko(p.brand)+' · '+p.name+' ×',products.indexOf(p))).join('');
  explore();rank();
 }
 function filter(){limit=6;explore()}
 el('Search').oninput=filter;
 el('Category').onchange=filter;
 el('People').onchange=e=>{count=Number(e.target.value);active=Math.min(active,count-1);notify('인원이 바뀌었어요. 저장하려면 다시 저장을 눌러 주세요.');paint()};
 el('Walk').onchange=e=>{people[active].walk=Number(e.target.value);notify('도보 한도를 변경했어요.');rank()};
 el('City').onchange=rank;
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');
  if(!b)return;
  const action=b.dataset.do,i=Number(b.dataset.id),items=people[active].items;
  if(action==='jump'){el('Results').focus();el('Results').scrollIntoView({block:'start'});return}
  if(action==='more'){limit+=6;explore();el('Products').querySelectorAll('button[data-do="toggle"]')[limit-6]?.focus();return}
  if(action==='reset'){el('Search').value=el('Category').value='';filter();return}
  if(action==='shop'){window.shopCheck?.(pair[Number(b.dataset.rank)],products[i].brand);return}
  if(action==='pair'){openBudget({stations:pair.slice(0,2),party:count});return}
  if(action==='basket'){
   openBudget({party:count,basket:people[0].items.map(({brand,name,group})=>({brand,name,qty:1,once:['daily','goods','beauty'].includes(group)}))});return;
  }
  if(action==='save'||action==='clear'){
   try{
    if(action==='clear'){localStorage.removeItem(key);notify('기기에서 저장 기록을 지웠어요.');return}
    if(party().some(p=>!p.items.length)){notify('모두 한 개 이상 선택한 뒤 저장해 주세요.');return}
    localStorage.setItem(key,JSON.stringify(party().map(p=>({walk:p.walk,items:p.items.map(({name,brand})=>({name,brand}))}))));
    notify('이 기기에 저장했어요.');
   }catch{notify('기기 저장소를 사용할 수 없어요. 화면의 선택은 유지돼요.')}
   return;
  }
  if(action==='person'){active=i;notify(label(i)+'의 상품을 선택하세요.')}
  if(action==='remove'||action==='toggle'){
   const n=items.indexOf(products[i]);
   if(n!==-1)items.splice(n,1);
   else if(items.length>=8){notify('한 사람당 8개까지 선택할 수 있어요.');return}
   else items.push(products[i]);
   notify(label(active)+' · '+items.length+'개 선택');
  }
  const jump=el('Results').contains(b);
  paint();
  if(jump)el('Search').focus();
  else root.querySelector('[data-do="'+action+'"][data-id="'+i+'"]')?.focus({preventScroll:true});
 });
 paint();
}
