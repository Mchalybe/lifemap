'use strict';
(()=>{
 if(typeof $!=='function'||typeof current==='undefined'||!current||!$('planOpen'))return;
 let ready=false, profiles=false;
 function activate(team,changes){
  if(typeof stayInit!=='function'||(team&&typeof planProfiles!=='function')){
   show('계획 도구를 열 수 없어요','연결을 확인하고 새로고침해 주세요.');return;
  }
  if(!ready){stayInit();ready=true}
  if(team&&!profiles){planProfiles(data=>activate(false,data));profiles=true}
  if(changes)window.stayApply(changes);
  document.body.classList.add('amView','planning');
  $('travelPlan').hidden=false;
  $('stayBudget').hidden=team;
  $('myRoutine').hidden=!team;
  for(const id of ['amHome','amPlanner','planOpen','budgetTab','profileTab'])
   $(id).setAttribute('aria-pressed',String(id==='planOpen'||id===(team?'profileTab':'budgetTab')));
  scrollTo(0,0);
 }
 $('planOpen').hidden=false;
 $('planOpen').onclick=$('budgetTab').onclick=()=>activate(false);
 $('profileTab').onclick=()=>activate(true);
 const mode=new URLSearchParams(location.search).get('plan');
 if(['stay','group'].includes(mode)&&!location.hash)activate(mode==='group');
})();

// Japan time, independent of the traveler's device time zone.
function shopCheck(title,brand,ref){
 const p=plots.find(x=>x.title===title);
 if(!p)return;
 const shops=[...p.opts,...window.MEALS?.[title]||[]].filter(s=>s.b===brand&&s.ref)
  .sort((a,b)=>Number(!!reviewed(p,a)?.indoor)-Number(!!reviewed(p,b)?.indoor)||a.m-b.m);
 if(!shops.length)return show('매장 확인','등록된 지점이 없어요.');
 const jst=new Date(Date.now()+9*3600000).toISOString();
 const locator=window.storeLocators?.[brand];
 show(title+'역 · '+(labels[brand]||brand),
  '<div id="visit"><div class="visitFields"><label>방문일<input type="date" id="visitDate" value="'+jst.slice(0,10)+'"></label>'+
  '<label>일본 시간<input type="time" id="visitTime" value="'+jst.slice(11,16)+'"></label></div>'+
  '<div id="visitShops" aria-live="polite"></div>'+
  (locator?link(locator,'공식 매장 찾기 · 휴점 확인'):'')+'</div>');
 function update(){
  const date=$('visitDate').value,time=$('visitTime').value;
  $('visitShops').innerHTML=shops.map(s=>{
   const door=s.door||window.MEAL_EXITS?.[p.title]?.[s.ref];
   const note=reviewed(p,s)?.note;
   const guide=window.GATE_GUIDES?.[p.jp]||(p.jp==='御徒町'?'https://www.jreast.co.jp/estation/stations/355.html':'');
   return '<article><strong>'+esc(s.name||brand)+(s.ref===ref?' · 선택한 지점':'')+'</strong>'+
    (typeof storeTime==='undefined'?'영업시간을 불러오지 못했어요.':storeTime.summary(s,date,time))+
    '<p>'+esc(walkDescription(p,s,null))+
    (door?.m?' · '+esc(gateLabel(door))+'에서 약 '+door.m+'m (역 내부 제외)':' · 출구 미확인')+
    (s.floor?' · '+esc(s.floor):'')+
    (s.offset>25?' · 마지막 '+s.offset+'m 추정':'')+
    (note?'<br>'+esc(note):'')+'</p><small>지도상 매장 위치까지의 추정치예요. 실제 입구와 층을 확인하세요.</small>'+
    '<div class="visitLinks">'+link(walk(p,s),'역에서 길찾기')+
    (typeof guide==='string'&&guide?link(guide,'역 구내도'):'')+
    link('https://www.openstreetmap.org/'+s.ref,'지도 원본')+'</div></article>';
  }).join('');
 }
 $('visitDate').oninput=$('visitTime').oninput=update;
 update();
}
