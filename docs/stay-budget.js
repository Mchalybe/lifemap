/* Room rates and hotel walks are user estimates. Only public menu IDs and
   local numeric inputs are saved. No hotel name, address or tracking. */
function stayPriceValid(p,station){
 return typeof window.priceApplies!=='function'||window.priceApplies(p,station)!==false;
}
function stayReplacement(original,result,products){
 if(!['coffee','meal'].includes(original.group))return null;
 const candidates=products.filter(p=>p.group===original.group&&Number.isInteger(p.yen)&&p.yen>0&&
  result.byBrand.has(p.brand)&&stayPriceValid(p,result.station));
 const distance=p=>result.byBrand.get(p.brand).m;
 function priority(p){
  if(p.brand===original.brand&&p.name===original.name)return 0;
  if(p.brand===original.brand)return 1;
  if(p.group==='coffee')return ['タリーズ','コメダ珈琲店','スターバックス','ドトール'].includes(p.brand)?2:3;
  if(/규동|소고기 덮밥/.test(p.name))return 2;
  if(/덮밥|도리아|정식|도시락|우동|소바/.test(p.name))return 3;
  return 4;
 }
 return candidates.sort((a,b)=>priority(a)-priority(b)||distance(a)-distance(b)||a.yen-b.yen)[0]||null;
}
// Use UTC only for calendar arithmetic. Input dates refer to the local Japanese day.
function stayDates(start,end,nights,today,derive='end'){
 const day=86400000;
 const stamp=s=>{
  if(!/^\d{4}-\d\d-\d\d$/.test(s))return NaN;
  const time=Date.parse(s+'T00:00:00Z');
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===s?time:NaN;
 };
 const iso=t=>new Date(t).toISOString().slice(0,10);
 if(!start&&!end)return {checkin:'',checkout:'',nights};
 const invalid={error:'체크인은 오늘부터, 체크아웃은 체크인 다음 날부터 30박까지 선택하세요.'};
 if(!Number.isInteger(nights)||nights<1||nights>30)return invalid;
 let a=stamp(start),b=stamp(end);
 if(!start&&Number.isFinite(b))a=b-nights*day;
 if((derive==='end'||!end)&&Number.isFinite(a))b=a+nights*day;
 if(!(a>=stamp(today)&&b>a&&b-a<=30*day&&b<253402300800000))return invalid;
 return {checkin:iso(a),checkout:iso(b),nights:(b-a)/day};
}
function stayEstimate(station,room,minutes,nights,party,basket,products,shops,reviews={},rateMode='night'){
 const byBrand=new Map();
 for(const shop of shops){
  if(!shop.ref||!Number.isFinite(shop.m)||shop.m<=0)continue;
  const review=reviews[station.title];
  if(review?.ref===shop.ref&&review.indoor)continue;
  const old=byBrand.get(shop.b);
  if(!old||old.m>shop.m)byBrand.set(shop.b,shop);
 }
 const stops=new Map(),missing=[],lines=[];
 let goods=0;
 for(const it of basket){
  const item=products.find(p=>p.brand===it.brand&&p.name===it.name);
  const shop=item&&byBrand.get(item.brand);
  const count=it.qty*(it.once?1:nights);
  const region=item&&!stayPriceValid(item,station);
  if(!shop||region||!Number.isInteger(item.yen)||item.yen<=0){
   missing.push({...it,region});lines.push(null);continue;
  }
  const cost=count*item.yen;
  goods+=cost;
  const visits=it.once?1:nights;
  const existing=stops.get(shop.ref);
  if(!existing||visits>existing.visits)stops.set(shop.ref,{shop,visits});
  lines.push({shop,item,cost,count});
 }
 let meters=0,visits=0;
 for(const stop of stops.values()){
  visits+=stop.visits;
  meters+=stop.shop.m*2*stop.visits;
 }
 const walk=minutes===null?null:Math.ceil(meters/75+2*minutes*visits);
 const lodging=room===null?null:rateMode==='total'?room:room*nights;
 const total=lodging===null?null:lodging+party*goods;
 return {station,lines,stops:[...stops.values()],missing,visits,meters,walk,goods,lodging,total,
  complete:!missing.length&&total!==null&&walk!==null,byBrand};
}
function stayInit(){
 const root=document.getElementById('stayBudget');
 if(!root||root.dataset.stayReady)return;
 const stations=window.GEO?.plots||[],key='lifemap:stay:v1';
 const products=[...window.lifePrices||[],...window.foodPrices||[]]
  .filter(p=>p.brand&&p.name&&Number.isInteger(p.yen)&&p.yen>0);
 function family(p){
  if(!['daily','beauty'].includes(p.group))return p.group;
  const matches=['압축팩','소분','장바구니|토트백','안대','우비','클렌징','샴푸','화장수','마스크']
   .find(pattern=>new RegExp(pattern).test(p.name));
  return p.group+':'+(matches||p.name);
 }
 if(!stations.length||!products.length){
  root.textContent='가격표를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.';return;
 }
 root.dataset.stayReady='1';
 const E=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=n=>n===null?'입력 필요':n.toLocaleString('ko-KR')+'엔';
 const num=n=>n.toLocaleString('ko-KR');
 const valid=(n,max,min=1)=>Number.isInteger(n)&&n>=min&&n<=max;
 const station=t=>stations.find(s=>s.title===t);
 const id=it=>products.findIndex(p=>p.brand===it?.brand&&p.name===it?.name);
 const item=(p,qty=1,once=false)=>({brand:p.brand,name:p.name,qty,once});
 const brand=b=>(typeof labels!=='undefined'&&labels[b])||(typeof diningMenus!=='undefined'&&diningMenus[b]?.[0])||b;
 const mapped=new Set(stations.flatMap(s=>[...s.opts,...window.MEALS?.[s.title]||[]].map(shop=>shop.b)));
 const product=p=>brand(p.brand)+' · '+p.name+' · '+money(p.yen)+(p.note?.includes('엔부터')?'부터':'')+(mapped.has(p.brand)?'':' · 지도 미수록');
 const source=p=>/^https:\/\//.test(p.url)?'<a target="_blank" rel="noopener noreferrer" href="'+E(p.url)+'">'+E(brand(p.brand))+' 가격표 ↗</a>':'가격표 미확인';
 const defaults=['ドトール','すき家'].map((b,i)=>products.find(p=>p.brand===b&&p.group===['coffee','meal'][i])||products.find(p=>p.group===['coffee','meal'][i])).filter(Boolean);
 const state={stations:['오카치마치','우에노'].map((t,i)=>station(t)?t:stations[i%stations.length].title),
  rates:[12000,12500],rateModes:['night','night'],minutes:[6,2],party:2,nights:3,basket:(defaults.length?defaults:[products[0]]).map(p=>item(p))};
 let alternatives=[[],[]],warning='',exampleRates=[true,true];
 const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 let checkin='',checkout='',dateError='';
 const stale=['',''],origins=[null,null];
 const flag=(message,i)=>{
  if(!exampleRates[i]&&state.rates[i]!==null)stale[i]=message;
 };
 function load(data){
  if(!data||typeof data!=='object')return;
  if(valid(data.nights,30))state.nights=data.nights;
  if(valid(data.party,12))state.party=data.party;
  for(const i of [0,1]){
   if(station(data.stations?.[i])&&data.stations[i]!==state.stations[i]){
    state.stations[i]=data.stations[i];alternatives[i]=[];
   }
   if(valid(data.rates?.[i],9999999,0)){
    state.rates[i]=data.rates[i];exampleRates[i]=data.exampleRates?.[i]===true;
    state.rateModes[i]=data.rateModes?.[i]==='total'?'total':'night';stale[i]='';
   }
   if(valid(data.minutes?.[i],120,0))state.minutes[i]=data.minutes[i];
  }
  if(Array.isArray(data.basket)){
   const next=data.basket.filter(it=>id(it)!==-1&&valid(it.qty??1,99));
   if(next.length!==data.basket.length){warning='가격표가 달라 일부 품목을 확인할 수 없어요. 목록을 다시 확인해 주세요.';return}
   warning='';
   state.basket=next.map(it=>item(it,it.qty??1,it.once===true));
   alternatives=[0,1].map(i=>next.map((p,j)=>{
    const alt=data.alternatives?.[i]?.[j];
    if(!alt)return null;
    if(id(alt)>=0&&family(products[id(alt)])===family(products[id(p)]))return item(alt);
    warning='저장한 대체품이 바뀌었어요. 원래 상품을 확인해 주세요.';
    return null;
   }));
  }
 }
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&Array.isArray(saved.rates)&&!saved.exampleRates)saved.exampleRates=saved.rates.map((r,i)=>r===state.rates[i]);
  load(saved);
  for(const i of [0,1]){
   if(saved?.minutes?.[i]===null)state.minutes[i]=null;
   if(saved?.quoteReview?.[i])flag('저장한 견적의 날짜와 숙소를 다시 확인하세요.',i);
  }
 }catch{}
 const read=()=>JSON.parse(JSON.stringify({...state,alternatives,exampleRates,
  quoteReview:state.stations.map((s,i)=>!exampleRates[i]&&!!(stale[i]||checkin||direct?.get(i,station(s)))),
  minutes:state.minutes.map((m,i)=>direct?.get(i,station(state.stations[i]))?null:m)}));
 const shops=s=>[...s.opts,...window.MEALS?.[s.title]||[]];
 const basket=i=>state.basket.map((p,j)=>alternatives[i][j]?item(alternatives[i][j],p.qty,p.once):p);
 const option=(v,t,yes)=>'<option value="'+E(v)+'"'+(yes?' selected':'')+'>'+E(t)+'</option>';
 const count=(k,unit,max)=>'<select aria-label="'+unit+'" data-stay="'+k+'">'+Array.from({length:max},(_,i)=>option(i+1,(i+1)+unit,state[k]===i+1)).join('')+'</select>';
 const tag=i=>'AB'[i];
 const byCity=new Map();
 stations.forEach(s=>{if(!byCity.has(s.city))byCity.set(s.city,[]);byCity.get(s.city).push(s.title)});
 const hotel=i=>{
  const options=[...byCity].map(([city,titles])=>'<optgroup label="'+E(city)+'">'+titles.map(t=>option(t,t+'역',t===state.stations[i])).join('')+'</optgroup>').join('');
  const field=(k,label,max)=>'<label>'+label+'<input type="number" inputmode="numeric" step="1" min="0" max="'+max+'" required data-stay="'+k+'" data-side="'+i+'" value="'+(state[k][i]??'')+'"></label>';
  return '<fieldset><legend>숙소 '+tag(i)+'</legend><label>가까운 역<select data-side="'+i+'" data-stay="stations">'+options+'</select></label>'+
    field('minutes','역까지 편도 · 분',120)+
    (direct?'<button type="button" data-hotel-pick="'+i+'">숙소 위치 선택</button><small data-hotel-note="'+i+'"></small>':'')+
    '<label>객실 요금 기준<select data-rate-mode="'+i+'">'+option('night','1박당',state.rateModes[i]==='night')+option('total','숙박 총액',state.rateModes[i]==='total')+'</select></label>'+
    field('rates','세금 포함 · 엔',9999999)+'<small data-rate-note="'+i+'"></small>'+
    '<label class="sbConfirm" hidden><input type="checkbox" data-rate-confirm="'+i+'">금액 확인했어요</label><div data-room-links="'+i+'"></div></fieldset>';
 };
 const groups={coffee:'따뜻한 커피',iced:'아이스커피',soy:'두유 음료',breakfast:'아침 식사',dessert:'디저트',meal:'식사',snack:'간식',water:'물',drink:'음료',beauty:'뷰티',goods:'생활용품',daily:'생활용품'};
 const onceByDefault=p=>['daily','goods','beauty'].includes(p.group);
 const grouped=[...new Set(products.map(p=>p.group))].map(g=>[g,products.filter(p=>p.group===g)]);
 function productOptions(selected,available=null){
  return grouped.map(([g,items])=>{
   const group=items.filter(p=>!available||available(p));
   return group.length?'<optgroup label="'+E(groups[g]||g||'기타')+'">'+group.map(p=>option(id(p),product(p),id(p)===selected)).join('')+'</optgroup>':'';
  }).join('');
 }
 function renderEditor(){
  root.innerHTML='<header><small>숙소 A / B</small><h2>숙박비에 생활비를 더하면?</h2><p>예약 화면의 세금 포함 금액을 넣어 보세요. 날짜별 가격이 다르면 숙박 총액을 선택하세요.</p></header>'+
   '<div class="sbDates"><label>체크인 · 선택<input id="sbCheckin" type="date" min="'+today()+'" value="'+checkin+'"></label>'+
   '<label>체크아웃<input id="sbCheckout" type="date" min="'+today()+'" value="'+checkout+'"></label></div>'+
   '<div id="sbDateError" role="alert" hidden></div>'+
   '<div class="sbDays">'+count('nights','박',30)+count('party','명',12)+'<span>객실 1개 기준</span></div>'+
   '<div class="sbHotels">'+hotel(0)+hotel(1)+'</div>'+
   '<div id="sbResult" role="status" aria-atomic="true"></div><button type="button" id="sbAccept" hidden>현재 장바구니로 다시 계산</button>'+
   '<div id="sbOffers" hidden></div><h3>한 사람의 장바구니</h3><p>두 숙소에서 같은 품목을 찾아요. 직접 대체품을 고를 수도 있어요.</p>'+
   '<div id="sbItems"></div><button type="button" id="sbAdd">＋ 품목 추가</button>'+
   '<div id="sbStops"></div><details class="sbRules"><summary>계산 방법과 한계</summary>'+
   '<p>객실료는 일행 전체 1실, 매일 구매는 1박당 한 번, 한 번 구매는 여행 전체에 한 번으로 계산해요. 수량은 1인 기준이에요. 추가 인원 요금과 세금은 객실료에 포함해 입력하세요.</p>'+
   '<p>일행이 함께 각 매장에 따로 다녀오는 경우예요. 같은 매장에서는 여러 품목을 한꺼번에 사고, 여행 중 한 번 사는 품목은 첫날에 합쳐요. 같은 상품을 추가하면 수량을 합산해요. 매장 간 지름길은 반영하지 않아요.</p>'+
   '<p>숙소 위치를 고르면 역을 거치지 않고 숙소에서 매장까지 계산해요. 그 외에는 입력한 편도 시간과 역 대표점에서 매장까지의 예상 도보 시간을 합산하고, 거리 표시는 역과 매장 사이만 포함해요. 분당 75m 기준이며 대기·층간 이동·식사 시간은 제외해요.</p>'+
   '<p>수록된 매장 중 같은 브랜드의 가장 가까운 지점을 사용해요. 공식 시작가·온라인가가 포함되며 묶음 결제 시 세액이 달라질 수 있어요. 실제 지점별 가격, 재고, 영업 여부는 다를 수 있어요. 교통비 등 목록 밖 지출은 제외해요.</p></details>'+
   '<footer><span id="sbSaved"></span><button type="button" id="sbReset">예시로 초기화</button></footer>';
  direct?.sync();
 }
 const el=id=>root.querySelector('#'+id);
 function setDates(start,end,derive){
  const dates=stayDates(start,end,state.nights,today(),derive);
  dateError=dates.error||'';
  if(dateError)return;
  if(dates.checkin!==checkin||dates.checkout!==checkout)
   [0,1].forEach(i=>flag('일정이 바뀌었어요. 요금을 확인하세요.',i));
  checkin=el('sbCheckin').value=dates.checkin;checkout=el('sbCheckout').value=dates.checkout;
  state.nights=dates.nights;root.querySelector('[data-stay="nights"]').value=state.nights;
 }
 function syncQuote(i,s,hotel){
  if(origins[i]!==hotel){
   if(origins[i]||hotel)flag('숙소가 바뀌었어요. 요금을 확인하세요.',i);
   origins[i]=hotel;
  }
  const note=root.querySelector('[data-rate-note="'+i+'"]');
  const confirm=root.querySelector('[data-rate-confirm="'+i+'"]');
  confirm.parentElement.hidden=!stale[i];confirm.checked=false;
  note.classList.toggle('sbStale',!!stale[i]);
  note.textContent=stale[i]||(state.rates[i]===null?'요금을 입력하세요.':(exampleRates[i]?'예시':'입력')+' · '+(state.rateModes[i]==='total'?state.nights+'박 합계':'1박당'));
  const links=root.querySelector('[data-room-links="'+i+'"]');
  links.innerHTML=dateError?'':window.roomLinks?.({station:s,hotel:hotel||null,checkin,checkout,party:state.party,nights:state.nights,side:i})||'';
 }
 const initial={stations:['오카치마치','우에노'],rates:[12000,12500],exampleRates:[true,true],minutes:[6,2],party:2,nights:3,basket:(defaults.length?defaults:[products[0]]).map(p=>item(p))};
 function summary(pair){
  const [a,b]=pair,different=basket(0).some((p,j)=>id(p)!==id(basket(1)[j]));
  const review=stale.some(Boolean);
  const ready=a.complete&&b.complete&&!warning&&!dateError&&!review;
  const cheaper=a.total<=b.total?0:1,faster=a.walk<=b.walk?0:1;
  const gap=Math.abs(a.total-b.total),minutes=Math.abs(a.walk-b.walk);
  const invalid=pair.some(p=>p.total===null||p.walk===null);
  const verdict=ready?(gap?'숙소 '+tag(cheaper)+'가 '+money(gap)+' 저렴해요':'두 숙소의 비용이 같아요'):
   dateError||warning||(review?'객실료를 확인하면 비교할 수 있어요':invalid?'객실료와 도보 시간을 확인해 주세요':'찾지 못한 품목이 있어 총액 비교를 보류했어요');
  const extra=ready?(minutes?'숙소 '+tag(faster)+'에서 총 '+num(minutes)+'분 덜 걸어요.':'총 도보 시간이 같아요.'):(dateError?'일정이 유효하지 않아 이전 일수 기준으로 표시해요.':review?'금액을 수정하거나 확인란에 체크하세요.':invalid?'객실료는 0~9,999,999엔, 도보는 0~120분까지 정수로 입력하세요.':'아래 장바구니에서 대체품을 골라 보세요.');
  const card=(r,i)=>'<div><small>'+tag(i)+' · '+E(r.station.title)+'역'+(r.hotel?' 인근 숙소 출발':' 경유')+'</small><b>'+(r.missing.length?'일부 미확인':money(r.total))+'</b>'+
   '<span>객실 '+money(r.lodging)+(stale[i]?' (재확인)':r.lodging!==null&&exampleRates[i]?' (예시)':'')+'</span><span>상품 '+money(r.goods*state.party)+(r.missing.length?' + 미확인':'')+'</span>'+
   '<span>상품 1인 '+money(r.goods)+(r.missing.length?' + 미확인':'')+'</span>'+
   (r.complete&&state.party>1?'<span>1인 총액 약 '+money(Math.round(r.total/state.party))+'</span>':'')+
   '<span>'+(r.missing.length?'확인된 매장만 ':'')+'왕복 '+r.visits+'회</span><strong>'+(r.walk===null?'시간 입력 필요':'약 '+num(r.walk)+'분')+'</strong></div>';
  const basis=state.rates.includes(null)?'객실료 입력 필요':exampleRates.some(Boolean)?'예시 객실료 포함':'입력한 객실료 기준';
  return '<small>'+state.nights+'박 · '+state.party+'명 전체 예상 · '+basis+' · 상품 표시가'+(different?' · 숙소별 상품이 달라요':' · 동일 품목')+'</small>'+
   '<h3>'+E(verdict)+'</h3><p>'+extra+'</p><div class="sbPair">'+card(a,0)+card(b,1)+'</div>'+
   (ready&&gap&&minutes&&faster!==cheaper?'<p class="sbTrade">덜 걷는 숙소 '+tag(faster)+'의 추가 비용은 일행 전체 10분당 약 '+money(Math.round(gap*10/minutes))+'이에요.</p>':'')+
   (pair.some(r=>r.hotel&&r.stops.length)?'<button type="button" id="sbWalkLink">숙소 도보 경로 보기 ↓</button>':'');
 }
 function offers(pair){
  const box=el('sbOffers'),suggest=[],applied=[];
  pair.forEach((r,i)=>state.basket.forEach((it,j)=>{
   const p=products[id(it)],prev=alternatives[i][j],active=products[id(prev)]||p;
   const line=r.lines[j];
   const replacement=line?line.item:stayReplacement(p,r,products);
   if(!replacement||line&&!prev)return;
   const old=line?p:active;
   const missing=!r.byBrand.has(old.brand)?'매장 미확인':!stayPriceValid(old,r.station)?'지역 가격 미확인':'직접 교체';
   const shop=r.byBrand.get(replacement.brand);
   const convenience=['7-ELEVEN','LAWSON','FamilyMart','MINISTOP'].includes(replacement.brand);
   const detail='<div class="sbSwap"><small>'+tag(i)+' · '+E(r.station.title)+'역 · '+E(brand(old.brand)+' '+old.name)+' ('+missing+')</small>'+
    '<b>→ '+(convenience?'편의점 ':'')+E(product(replacement))+'</b><small>'+ (r.hotel?'숙소':'역')+'에서 편도 '+shop.m+'m · '+source(replacement)+'</small></div>';
   (line?applied:suggest).push({i,j,replacement,detail});
  }));
  box.hidden=!(suggest.length||applied.length);
  const missing=pair.reduce((n,r)=>n+r.missing.length,0)-suggest.length;
  box.innerHTML=(suggest.length?'<h4>같은 용도로 바꿔 볼까요?</h4><p>커피는 카페, 한 끼는 덮밥류를 우선하고 같은 순위에선 가까운 매장을 골랐어요. 양과 구성은 다를 수 있어요.</p>'+
   suggest.map(s=>s.detail).join('')+
   (missing?'<p>아직 '+missing+'건은 대체품을 직접 골라야 해요.</p>':'')+
   '<button type="button" id="sbUseOffers">제안 '+suggest.length+'건 적용하고 비교하기</button>':'')+
   (applied.length?'<h4>대체품 '+applied.length+'건 적용 중</h4>'+applied.map(s=>s.detail).join('')+
    '<button type="button" id="sbUndoOffers">원래 상품으로 모두 되돌리기</button>':'');
  if(suggest.length)el('sbUseOffers').onclick=()=>{
   for(const {i,j,replacement} of suggest)alternatives[i][j]=id(replacement)===id(state.basket[j])?null:item(replacement);
   showTotals();
  };
  if(applied.length)el('sbUndoOffers').onclick=()=>{alternatives=[[],[]];showTotals()};
 }
 function showTotals(){
  paint(true);const result=el('sbResult');result.tabIndex=-1;
  result.focus({preventScroll:true});result.scrollIntoView({block:'center'});
 }
 function row(it,j,pair){
  const p=products[id(it)];
  const name=(j+1)+'번째 품목';
  const choices=pair.map((r,i)=>{
   const line=r.lines[j],sel=id(alternatives[i][j]);
   const opts=productOptions(sel,q=>family(q)===family(p)&&q!==p&&r.byBrand.has(q.brand)&&stayPriceValid(q,r.station));
   const reason=stayPriceValid(products[sel]||p,r.station)?'매장 미확인':'지역 가격 미확인';
   return '<div><label>'+tag(i)+' · '+(line?money(line.cost)+' / 인':reason)+
    (sel>=0?'<small>'+E(product(products[sel]))+'</small>':'')+
    (opts||sel>=0?'<select aria-label="'+name+' 숙소 '+tag(i)+' 대체품" data-alt="'+j+'" data-side="'+i+'">'+option(-1,'원래 상품',sel<0)+
     (sel>=0&&!line?option(sel,'확인 불가 · '+product(products[sel]),true):'')+opts+'</select>':'<span>대체품 없음</span>')+'</label></div>';
  }).join('');
  const missing=pair.some(r=>!r.lines[j]),alt=alternatives.some(a=>a[j]);
  const applied=new Map();
  pair.forEach((r,i)=>{
   const line=r.lines[j];if(!line)return;
   if(!applied.has(line.item))applied.set(line.item,[]);
   applied.get(line.item).push(tag(i)+' · '+r.station.title+'역 · '+(line.shop.name||brand(line.shop.b)));
  });
  const info=q=>'<p><b>'+E(q.name)+'</b> · '+source(q)+'<br><span lang="ja">'+E(q.ja||q.name)+'</span> · '+money(q.yen)+'<br>'+E(q.note||'')+' '+E(q.checked||'')+'</p>';
  const details=[...applied].map(([q,where])=>'<div class="sbApplied">'+where.map(place=>'<small>'+E(place)+'</small>').join('')+
   info(q)+(window.stockCheck?.(q)||'')+'</div>').join('')+
   (applied.has(p)?'':'<small>원래 상품 · 두 숙소 모두 미적용</small>'+info(p));
  const amount=alt||missing?pair.map((r,i)=>tag(i)+' '+(r.lines[j]?money(r.lines[j].cost):'미확인')).join(' · '):money(pair[0].lines[j].cost);
  return '<article data-line="'+j+'"><div class="sbPick"><select aria-label="'+name+'" data-product="'+j+'">'+productOptions(id(it))+'</select>'+
   '<button type="button" aria-label="'+name+' 삭제" data-remove="'+j+'">삭제</button></div>'+
   '<small class="sbName">'+(alt||missing?'원래 상품 · ':'')+E(product(p))+'</small><div class="sbQty"><select aria-label="'+name+' 구매 빈도" data-once="'+j+'">'+option(0,'매일',!it.once)+option(1,'여행 중 한 번',it.once)+'</select>'+
   '<select aria-label="'+name+' 수량" data-qty="'+j+'">'+Array.from({length:99},(_,k)=>option(k+1,(k+1)+'개',it.qty===k+1)).join('')+'</select>'+
   '<b>'+(alt||missing?'1인 · '+amount:amount+'/인')+'</b></div>'+
   '<details data-more="alt'+j+'" '+(missing||alt?'open':'')+'><summary>'+(missing?'확인 불가 · 대체품 찾기':alt?'숙소별 선택 확인':'숙소별 대체품 보기')+'</summary>'+choices+'</details>'+
   '<details data-more="src'+j+'"><summary>공식 가격 · 일본어 이름 · 재고 확인</summary>'+details+'</details></article>';
 }
 function route(r,i){
  return '<div><h4>'+tag(i)+' · '+E(r.station.title)+'역</h4>'+
   '<p>'+(r.hotel?'숙소':'역')+' ↔ 매장 합계 '+num(r.meters)+'m'+(r.missing.length?' · 확인된 매장만':'')+'</p>'+
   r.stops.map(({shop,visits})=>'<div class="sbStop"><span>'+E(brand(shop.b))+' · '+visits+'회<br><small>'+(r.hotel?'숙소':'역')+'에서 편도 '+shop.m+'m</small></span>'+
    (r.hotel||typeof window.shopCheck==='function'?'<button type="button" data-shop="'+E(shop.b)+'" data-ref="'+E(shop.ref)+'" data-side="'+i+'">매장 보기</button>':'')+'</div>').join('')+
   r.missing.map(it=>'<small>'+E(it.name)+(it.region?' · 지역 가격 미확인':' · 매장 미확인')+'</small>').join('')+'</div>';
 }
 function paint(editor=false,save=true){
  direct?.sync();
  el('sbDateError').textContent=dateError;el('sbDateError').hidden=!dateError;
  const focus=document.activeElement;
  const keep=root.contains(focus)&&focus.closest('#sbItems')?[...el('sbItems').querySelectorAll('button,select,summary')].indexOf(focus):-1;
  const open=[...root.querySelectorAll('details[data-more][open]')].map(d=>d.dataset.more);
  const pair=state.stations.map((t,i)=>{
   const s=station(t),hotel=direct?.get(i,s);
   syncQuote(i,s,hotel);
   const result=stayEstimate(s,state.rates[i],hotel?0:state.minutes[i],state.nights,state.party,basket(i),products,hotel?hotel.shops:shops(s),window.routeReview,state.rateModes[i]);
   result.hotel=!!hotel;
   return result;
  });
  el('sbResult').innerHTML=summary(pair);
  offers(pair);
  el('sbAccept').hidden=!warning;
  if(editor){
   el('sbItems').innerHTML=state.basket.map((it,j)=>row(it,j,pair)).join('')||'<p>숙박비만 비교 중이에요.</p>';
   for(const k of open)root.querySelector('[data-more="'+k+'"]')?.setAttribute('open','');
   if(keep>=0)(el('sbItems').querySelectorAll('button,select,summary')[keep]||el('sbAdd')).focus({preventScroll:true});
  }
  el('sbStops').innerHTML=state.basket.length?'<h3>함께 다녀올 매장</h3><p>숙소 위치를 고른 경우 매장까지 바로 왕복하고, 그 외에는 역을 거쳐요. 같은 매장은 하루 한 번만 방문해요.</p><div class="sbPair">'+pair.map(route).join('')+'</div>':'';
  el('sbSaved').textContent='날짜와 숙소 위치는 저장하지 않아요.';
  if(save&&!warning&&!dateError&&pair.every(p=>p.total!==null&&p.walk!==null)){
   const snapshot=read();
   try{localStorage.setItem(key,JSON.stringify(snapshot))}catch{el('sbSaved').textContent='기기에 저장할 수 없어요.'}
   window.dispatchEvent(new CustomEvent('stay:change',{detail:snapshot}));
  }else if(warning||pair.some(p=>p.total===null||p.walk===null))el('sbSaved').textContent='입력을 확인하면 저장해요.';
 }
 root.addEventListener('input',e=>{
  if(!e.target.matches('input[data-stay]'))return;
  const {stay,side}=e.target.dataset;
  state[stay][side]=e.target.validity.valid?e.target.valueAsNumber:null;
  if(stay==='rates'){exampleRates[side]=false;stale[side]=''}
  paint(false);
 });
 root.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='sbCheckin'||t.id==='sbCheckout'){
   if(!t.value)setDates('','','end');
   else setDates(el('sbCheckin').value,el('sbCheckout').value,t.id==='sbCheckin'?'end':'nights');
   paint(true);return;
  }
  if(t.matches('[data-rate-confirm]')){
   const i=Number(t.dataset.rateConfirm);
   if(t.checked)stale[i]='';
   paint(false);
   root.querySelector('[data-stay="rates"][data-side="'+i+'"]').focus({preventScroll:true});return;
  }
  if(!t.matches('select'))return;
  if(t.hasAttribute('data-rate-mode')){
   const i=Number(t.dataset.rateMode);
   state.rateModes[i]=t.value;
   state.rates[i]=null;stale[i]='';exampleRates[i]=false;
   const input=root.querySelector('[data-stay="rates"][data-side="'+i+'"]');
   input.value='';paint(false);input.focus({preventScroll:true});return;
  }
  const {stay,side,product,qty,once,alt}=t.dataset,n=Number(t.value);
  if(stay==='stations'){state.stations[side]=t.value;alternatives[side]=[];stale[side]='';
   for(const field of ['minutes','rates']){
    state[field][side]=null;
    root.querySelector('input[data-stay="'+field+'"][data-side="'+side+'"]').value='';
   }}
  else if(stay){
   state[stay]=n;
   [0,1].forEach(i=>flag(stay==='party'?'인원이 바뀌었어요. 요금을 확인하세요.':'숙박 일수가 바뀌었어요. 요금을 확인하세요.',i));
   if(stay==='nights')setDates(el('sbCheckin').value,'','end');
  }
  else if(product!==undefined){
   const prev=state.basket[product];
   const next=products[n];
   state.basket[product]=item(next,prev.qty,onceByDefault(products[id(prev)])===onceByDefault(next)?prev.once:onceByDefault(next));
   alternatives.forEach(a=>a[product]=null);
  }else if(qty!==undefined)state.basket[qty].qty=n;
  else if(once!==undefined)state.basket[once].once=!!n;
  else if(alt!==undefined)alternatives[side][alt]=n<0?null:item(products[n]);
  paint(true);
 });
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const {remove,shop,side}=b.dataset;
  if(b.id==='sbWalkLink'){
   const stops=el('sbStops');stops.tabIndex=-1;stops.focus({preventScroll:true});
   stops.scrollIntoView({block:'start'});return;
  }
  if(shop){
   const index=Number(side),title=state.stations[index];
   if(direct?.get(index,station(title)))direct.show(index,shop);
   else window.shopCheck?.(title,shop,b.dataset.ref);
   return;
  }
  if(b.id==='sbAccept'){warning='';paint(true);return}
  if(b.id==='sbAdd'){
   const p=products.find(q=>mapped.has(q.brand)&&state.basket.every(it=>id(it)!==id(q)))||products[0];
   state.basket.push(item(p,1,onceByDefault(p)));paint(true);
   el('sbItems').querySelector('article:last-child select').focus();return;
  }
  if(remove!==undefined){
   state.basket.splice(Number(remove),1);alternatives.forEach(a=>a.splice(Number(remove),1));
   paint(true);return;
  }
  if(b.id==='sbReset'){
   direct?.clear?.();checkin=checkout=dateError='';load(initial);renderEditor();paint(true);root.querySelector('select').focus();
  }
 });
 const direct=window.hotelPicker?.(root,()=>state.stations,()=>{
  for(const i of [0,1])if(direct.get(i,station(state.stations[i]))){
   state.minutes[i]=null;
   root.querySelector('input[data-stay="minutes"][data-side="'+i+'"]').value='';
  }
  paint(true);
 });
 window.stayRead=read;
 window.useRoomQuote=(side,total)=>{
  if(![0,1,'0','1'].includes(side)||!valid(total,9999999,0)||dateError)return false;
  state.rateModes[side]='total';
  root.querySelector('[data-rate-mode="'+side+'"]').value='total';
  const input=root.querySelector('[data-stay="rates"][data-side="'+side+'"]');
  input.value=total;input.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
 };
 window.stayApply=data=>{
  const before=[...state.stations],oldParty=state.party,oldNights=state.nights;
  load(data);
  if(oldNights!==state.nights&&checkin)checkout=stayDates(checkin,'',state.nights,today()).checkout||'';
  state.stations.forEach((s,i)=>{
   if((oldParty!==state.party||oldNights!==state.nights)&&data.rates?.[i]==null)flag('인원이나 일정이 바뀌었어요. 요금을 확인하세요.',i);
   if(before[i]===s)return;
   if(data.rates?.[i]==null){state.rates[i]=null;stale[i]=''}
   if(data.minutes?.[i]==null)state.minutes[i]=null;
  });
  dateError='';renderEditor();paint(true);
 };
 renderEditor();paint(true,false);
}
