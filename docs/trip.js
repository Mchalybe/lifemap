// Keep the rendered snapshot deterministic. Only the browser remembers the trip length.
let tripDays,tripPeer=null;
function tripDayCount(n){return Number.isInteger(n)&&n>=1&&n<=14}
function tripTotals(study,row,mode,days){
 if(!tripDayCount(days))throw new RangeError('Invalid trip length');
 const sum=s=>s?{shop:s,yen:Number.isFinite(s.price)?s.price*days:null,meters:s.m*days}:null;
 const personal=sum(mode==='bean'?row.arabica:row.cheap);
 const top=sum(study.models&&study.leaders.includes(row.top?.b)?row.top:null);
 const diff=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?a-b:null;
 return {personal,top,yen:diff(personal?.yen,top?.yen),meters:diff(personal?.meters,top?.meters)};
}
function tripRender(study,r,mode,days=3){
 const title=mode==='bean'?'아라비카':study.cap+'엔 이내';
 const lead=study.leaders.length>1?'공동 최다':'최다';
 const num=n=>n.toLocaleString('ko-KR');
 const money=(x)=>x?.yen==null?'가격 미확인':num(x.yen)+'엔'+(x.shop.from?'부터':'');
 const station=x=>esc(x.city===r.city?x.title:x.city+' '+x.title)+'역';
 const total=row=>tripTotals(study,row,mode,days);
 const change=(yen,meters)=>{
  const cost=yen===null?'가격 차이 미확인 ·':!yen?'가격은 같고':num(Math.abs(yen))+'엔 '+(yen<0?'저렴하고':'비싸고');
  const walk=!meters?'거리도 같아요':num(Math.abs(meters))+'m '+(meters<0?'덜 걸어요':'더 걸어요');
  return '<span>'+cost+'</span> <span>'+(!meters&&yen!==0?'거리는 같아요':walk)+'</span>';
 };
 function receipt(row){
  const t=total(row),mine=t.personal,top=t.top;
  const description=!mine?'내 조건의 매장을 확인하지 못했어요':!study.models?'AI 측정 자료가 없어요':!study.leaders.length?'AI 언급을 확인할 수 없어요':!top?'주변에 최다 언급 체인이 확인되지 않아요':top.shop.ref===mine.shop.ref?'내 선택과 AI '+lead+' 언급 후보의 최저가 매장이 같아요':change(t.yen,t.meters);
  function line(x,label){
   if(!x)return '<div class="tripLine"><span>'+label+'</span><b>후보 미확인</b></div>';
   const s=x.shop,vote=study.models&&s.n!=null?' · '+s.n+'/'+study.models:'';
   return '<div class="tripLine"><span><small>'+label+vote+'</small>'+esc(s.label)+'</span><span>'+ (x.yen===null?money(x):link(s.url,money(x)))+'<small>'+num(x.meters)+'m</small></span></div>';
  }
  return '<div class="tripReceipt"><p>'+station(row)+' · '+days+'잔 합계</p><strong>'+description+'</strong>'+
   line(top,'AI '+lead+' 언급')+line(mine,title)+
   (row.aiUnknown?'<small>가격 미확인 최다 언급 후보는 차액에서 제외했어요.</small>':'')+'</div>';
 }
 const others=study.rows.filter(s=>s.index!==r.index);
 const available=others.filter(s=>total(s).personal).sort((a,b)=>{
  const x=total(a).personal,y=total(b).personal;
  return (x.yen??Infinity)-(y.yen??Infinity)||x.meters-y.meters;
 });
 const peer=others.find(s=>s.index===tripPeer)||available[0]||others[0];
 function compare(){
  if(!peer)return '';
  const a=total(r).personal,b=total(peer).personal;
  return '<details class="tripCompare"><summary>다른 숙소 근처 역과 비교하기</summary>'+
   '<label>두 번째 역<select aria-label="두 번째 숙소 근처 역" data-trip-peer>'+
   others.map(s=>'<option value="'+s.index+'"'+(s===peer?' selected':'')+'>'+station(s)+'</option>').join('')+'</select></label>'+
   (a&&b?'<p>'+title+' 기준으로 '+station(peer)+'에서 출발하면 '+station(r)+'보다 '+change(a.yen===null||b.yen===null?null:b.yen-a.yen,b.meters-a.meters)+'</p>':'')+
   receipt(peer)+'<button data-trip-use="'+peer.index+'">'+station(peer)+'에서 다시 고르기 →</button></details>';
 }
 return '<div class="tripHead"><p>GenRank × 내 여행</p><h2>매일 아침 한 잔씩 마신다면?</h2>'+
  '<label>여행 일수<select data-trip-days>'+Array.from({length:14},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===days?' selected':'')+'>'+(i+1)+'일</option>').join('')+'</select></label>'+
  '<small>'+amSources(false)+'</small></div><div class="tripBody"><div role="status">'+receipt(r)+'</div>'+compare()+
  '<details class="tripMethod"><summary>비교 기준과 가격 안내</summary>'+
  (study.models&&study.leaders.length?'<p>지도에 연결한 '+study.chains+'개 체인 중 일본 질문에 답한 AI '+study.models+'개가 가장 많이 언급한 체인은 '+esc(study.leaders.map(b=>labels[b]||b).join(' · '))+'입니다. 숫자는 해당 체인을 언급한 모델 수와 전체 응답 모델 수예요.</p>':'')+
  '<p>두 줄 모두 역 대표점에서 도보 '+study.mins+'분 이내에 각 조건에 맞는 최저 표시가를 골라요. 공동 최다를 모두 포함하고 같은 가격이면 가까운 곳을 택해요. 가격을 모르면 차액을 계산하지 않아요.</p>'+
  '<p>따뜻한 소형 커피 한 잔의 표시가와 편도 거리를 일수만큼 더했어요. 시작가 기준이라 지점에 따라 달라져요. 숙소에서 역까지의 거리와 역 내부 이동은 제외해요.</p></details></div>';
}
function tripBind(study,r,mode,onStation){
 const root=document.getElementById('amTrip');
 if(!root)return;
 const key='lifemap:tripDays:v1';
 if(tripDays===undefined){
  tripDays=3;
  try{
   const raw=localStorage.getItem(key);
   if(/^(?:[1-9]|1[0-4])$/.test(raw))tripDays=Number(raw);
  }catch{}
 }
 function paint(focus){
  const opened=['tripCompare','tripMethod'].filter(c=>root.querySelector('.'+c)?.open);
  root.innerHTML=tripRender(study,r,mode,tripDays);
  for(const c of opened){const panel=root.querySelector('.'+c);if(panel)panel.open=true}
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 }
 paint();
 root.hidden=false;
 root.onchange=e=>{
  if(e.target.matches('[data-trip-days]')){
   const n=Number(e.target.value);
   if(!tripDayCount(n))return;
   tripDays=n;
   try{localStorage.setItem(key,String(n))}catch{}
   paint('[data-trip-days]');
  }
  if(e.target.matches('[data-trip-peer]')){tripPeer=Number(e.target.value);paint('[data-trip-peer]')}
 };
 root.onclick=e=>{
  const b=e.target.closest('[data-trip-use]');
  if(!b)return;
  const p=plots[Number(b.dataset.tripUse)];
  if(p){tripPeer=r.index;onStation(p,mode,study.cap)}
 };
}
