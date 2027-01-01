(() => {
 if(typeof $!=='function'||typeof current==='undefined'||!current||!$('morning')||typeof morningData!=='function'||typeof amResult!=='function')return;
 const storageKey='lifemap:morning:v1';
 const nowJST=(days=0)=>new Date(Date.now()+9*3600000+days*86400000).toISOString().slice(0,10);
 const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
 const readPlan=()=>{
  try{
   const x=JSON.parse(localStorage.getItem(storageKey));
   if(x&&plots.some(p=>p.title===x.station)&&['price','bean'].includes(x.mode)&&
    typeof x.ref==='string'&&typeof x.date==='string'&&typeof x.time==='string'&&
    (x.quantity===undefined||[1,2].includes(x.quantity))&&(x.cap===undefined||[350,415].includes(x.cap))&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)&&new Date(x.date+'T00:00:00Z').toISOString().slice(0,10)===x.date)return x;
  }catch{}
  return null;
 };
 let plan=readPlan(),station=plots.find(p=>p.title===plan?.station)||plots.find(p=>p.title==='오카치마치')||plots[0];
 let quantity=plan?.quantity||1,mode=plan?.mode||'price',study,row,candidate,shop;
 const expired=x=>Date.parse(x.date+'T'+x.time+':00+09:00')<=Date.now();
 const higher=menus[0].filter(([tags,,,price])=>tags.includes(2)&&price>350).map(menu=>menu[3]).sort((a,b)=>a-b)[0];
 function revealMorning(){
  const focus=()=>{ $('amStation').focus({preventScroll:true});$('morning').scrollIntoView({block:'start',behavior:'instant'}); };
  if(history.state?.lifeOverlay){
   const after=()=>requestAnimationFrame(()=>requestAnimationFrame(focus));
   window.addEventListener('popstate',after,{once:true});
   setTimeout(()=>window.removeEventListener('popstate',after),1300);
  }
  requestAnimationFrame(focus);
 }
 function selectStation(p,key,cap=study?.cap||350){
  station=p;mode=key;
  study=morningData(p.city,cap===higher?cap:350);
  document.querySelector('[data-am="price"]').textContent=study.cap+'엔 이내';
  row=study.rows.find(x=>x.title===p.title);
  paint();proof();
 }
 function isCurrentPlan(){
  return !!shop&&plan?.station===station.title&&plan.ref===shop.ref&&plan.mode===mode&&(plan.quantity||1)===quantity&&(plan.cap||350)===study.cap;
 }
 function moveTo(p,key,cap,cups=1){
  quantity=cups;
  selectStation(p,key,cap);
  revealMorning();
 }
 function paint(){
  candidate=mode==='price'?row.cheap:row.arabica;
  shop=candidate&&station.opts.find(s=>s.ref===candidate.ref);
  document.querySelector('.amEdition').textContent=station.city+' · 여행 첫 아침';
  $('amStation').textContent=station.title+'역 · 도보 5분 ▾';
  document.querySelectorAll('[data-am]').forEach(b=>press(b,b.dataset.am===mode));
  $('amAnswer').innerHTML=amResult(row,mode,study);
  $('amCite').innerHTML=amSources();
  const same=isCurrentPlan();
  $('amRoute').textContent=shop?'걸어갈 길 보기 →':'다른 역 고르기';
  $('amKeep').hidden=!shop;
  $('amKeep').textContent=same?'저장한 주문 보기':quantity===2?'두 잔 저장하기':'내일 아침 저장';
  press($('amKeep'),!!same);
  $('amFriend').hidden=!(row.cheap&&row.arabica&&row.cheap.ref!==row.arabica.ref&&typeof amFriendOpen==='function');
  $('amFriend').onclick=()=>amFriendOpen({study,row,mode});
  const jump=$('amJump');
  if(typeof tripBind==='function'){
   tripBind(study,row,mode,moveTo);
   jump.hidden=false;
   jump.onclick=()=>{
    const target=$('amTrip');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
   };
  }
  drawReturn();
 }
 function drawReturn(){
  const back=$('amReturn');
  back.hidden=!plan;
  if(!plan)return;
  const previous=plots.find(p=>p.title===plan.station)?.opts.find(s=>s.ref===plan.ref);
  back.innerHTML='<button id="amSaved"></button><button id="amClear">지우기</button>';
  $('amSaved').textContent=(expired(plan)?'지난 일정 · ':'')+(plan.date===nowJST()?'오늘':plan.date.slice(5).replace('-','/'))+' '+plan.time+' · '+plan.station+'역 '+(previous?labels[previous.b]:'저장한 커피')+(plan.quantity===2?' 두 잔':'')+' ›';
  $('amSaved').onclick=()=>{
   quantity=plan.quantity||1;
   selectStation(plots.find(p=>p.title===plan.station),plan.mode,plan.cap||350);
   if(shop?.ref===plan.ref)openPlan();
   else show('저장한 매장을 다시 확인해 주세요','<p>측정 자료가 바뀌어 이전 후보를 찾을 수 없어요. 현재 조건에서 새로 골라 주세요.</p>');
  };
  $('amClear').onclick=()=>{
   try{localStorage.removeItem(storageKey)}catch{show('일정을 지울 수 없어요','<p>브라우저의 사이트 저장 권한을 확인한 뒤 다시 시도해 주세요.</p>');return}
   plan=null;quantity=1;paint();$('amStation').focus();
  };
 }
 function proof(){
  const d=study,extra=d.cap>350,canRaise=!!higher&&(extra||d.extra>0);
  const pair=amWindow(d);
  $('amWins').hidden=!d.wins;
  $('amWins').textContent='AI 최다 언급 매장보다 싸고 가까운 역 '+d.wins+'곳 ›';
  $('amWins').onclick=()=>amAuditOpen(d,(i,key)=>moveTo(plots[i],key,d.cap),'wins');
  $('amWindow').hidden=!pair;
  if(pair){
   const {low,high}=pair;
   const next=extra?low:high;
   $('amScope').textContent=d.area+' '+d.total+'개 역 · 도보 '+d.mins+'분 내 아라비카';
   const flip=$('amFlip'), reveal=$('amReveal');
   flip.textContent=extra?'350엔으로 복귀':'+'+low.extra+'엔 써보기';
   press(flip,extra);
   flip.setAttribute('aria-label',next.cap+'엔으로 예산 변경');
   flip.onclick=()=>selectStation(station,mode,next.cap);
   $('amCount').textContent=d.cap+'엔 · '+d.both+'개 역';
   reveal.setAttribute('aria-label',d.cap+'엔 안에 아라비카가 있는 역 '+d.both+'곳 · '+(d.both?'매장 보기':'이유 보기'));
   reveal.onclick=()=>amAuditOpen(d,(i,key)=>moveTo(plots[i],key,d.cap),d.both?'both':d.split?'split':'all');
  }
  $('amFinding').innerHTML=amFinding(d);
  $('amBars').innerHTML=[['가격',d.cheap],['원두',d.arabica],['한 매장에서 둘 다',d.both]].map(([key,n])=>
   '<div><span>'+key+'</span><b>'+n+'개 역</b><i><u style="width:'+n/d.total*100+'%"></u></i></div>').join('');
  $('amRaise').hidden=!canRaise;
  press($('amRaise'),extra);
  $('amRaise').textContent=extra?'350엔 기준으로 돌아가기':'예산을 '+study.extra+'엔 늘리면?';
  $('amAudit').hidden=typeof amAuditOpen!=='function';
  $('amAudit').onclick=()=>amAuditOpen(d,(index,key)=>{
   moveTo(plots[index],key,d.cap);
  });
 }
 function stationPicker(){
  show('숙소 근처 역을 골라 보세요','<div id="amPicker"><input type="search" placeholder="예: 신주쿠, 渋谷, Osaka" aria-label="도시나 역 검색" autocomplete="off"><div id="amMatches"></div></div>');
  const field=$('amPicker').querySelector('input');
  const clean=x=>x.normalize('NFKC').toLowerCase().replace(/[\s·.,-]/g,'').replace(/(station|역|駅)$/,'');
  const rows=morningData('',study.cap).rows.map(r=>{
    const p=plots[r.index],names=[p.title,p.jp,stationLatin[p.title],p.city,stationLatin[p.city],p.city+p.title,(plots.find(t=>t.title===p.city)?.jp||'')+p.jp,(stationLatin[p.city]||'')+(stationLatin[p.title]||'')].filter(Boolean).map(clean);
    return {r,names};
  });
  function list(){
   const q=clean(field.value);
   const matches=rows.flatMap(({r,names})=>{
    const score=!q?(r.title===station.title?0:r.city===station.city?1:2):names.slice(0,3).includes(q)?0:names.some(x=>x.startsWith(q))?1:names.some(x=>x.includes(q))?2:3;
    return score===3?[]:[{r,score}];
   }).sort((a,b)=>a.score-b.score);
   $('amMatches').innerHTML=matches.map(({r})=>'<button data-amstation="'+r.index+'">'+esc(r.city+' · '+r.title)+'역 <small>'+([r.cheap?study.cap+'엔 이내':'',r.arabica?'아라비카':''].filter(Boolean).join(' · ')||'5분 내 조건 미확인')+'</small></button>').join('')||'<p role="status">조사한 역에 없어요. 도시 이름이나 가까운 역으로 찾아보세요.</p>';
  }
  field.oninput=list;list();field.focus();
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('amMatches').querySelector('button')?.click()};
  $('amMatches').onclick=e=>{
   const b=e.target.closest('[data-amstation]');if(!b)return;
   modal.close();moveTo(plots[+b.dataset.amstation],mode);
  };
 }
 function route(){
  if(!shop)return stationPicker();
  atlas.meal(station,shop,candidate.label,openPlan,true,'morning');
 }
 function openPlan(){
  if(!shop)return;
  const menu=menus[0][lists[0].indexOf(candidate.b)][4];
  const order=()=>menu+(quantity===2?'を二つお願いします。':'を一つお願いします。');
  const existing=isCurrentPlan();
  const url=walk(station,shop);
  show('아침 커피 주문서','<div id="amPlan"><small>'+esc(station.title)+'역 · '+shop.m+'m · '+esc(candidate.label)+'</small>'+
    (existing&&expired(plan)?'<small id="amExpired">지난 일정이에요. 다음 방문일을 골라 다시 저장하세요.</small>':'')+'<p lang="ja">'+esc(order())+'</p><span>직원에게 이 문장을 보여주세요.</span>'+
    '<label class="amCups">같은 메뉴로 <select id="amCups"><option value="1">한 잔</option><option value="2">두 잔</option></select><output id="amTotal"></output></label>'+
    '<div class="amWhen"><label>방문일<input id="amDate" type="date" min="'+nowJST()+'" value="'+(existing&&plan.date>=nowJST()?plan.date:nowJST(1))+'"></label>'+
    '<label>일본 시간<input id="amClock" type="time" value="'+(existing?plan.time:'08:30')+'"></label></div>'+
    '<div id="amHours" role="status"></div><button id="amSave">'+(existing?'저장한 일정 변경':'이 기기에 저장')+'</button>'+
    '<button id="amCalendar">캘린더에 추가할 파일 받기 ↓</button><div role="status" id="amMessage"></div>'+
    '<small>한 건만 저장해요. 캘린더 파일을 열어 등록하고 알림을 허용해 주세요. 방문 전 영업시간을 확인하세요.</small>'+
    '<div class="amLinks">'+link(candidate.url,'메뉴 확인')+link(url,'길찾기')+'</div></div>');
  const cups=$('amCups');
  function updateOrder(){
   $('amPlan').querySelector('[lang=ja]').textContent=order();
   $('amTotal').textContent=candidate.price==null?'가격 미확인':'합계 '+(candidate.price*quantity).toLocaleString('ko-KR')+'엔'+(candidate.from?'부터':'');
  }
  cups.value=String(quantity);
  cups.onchange=()=>{
   quantity=cups.value==='2'?2:1;
   updateOrder();
   $('amMessage').textContent='수량을 바꿨어요. 저장하려면 아래 버튼을 눌러 주세요.';
   paint();
  };
  updateOrder();
  const refreshHours=()=>{
   if(typeof storeTime!=='undefined')$('amHours').innerHTML=storeTime.summary(shop,$('amDate').value,$('amClock').value);
  };
  $('amDate').oninput=$('amClock').oninput=refreshHours;
  refreshHours();
  function details(){
   const date=$('amDate').value,time=$('amClock').value;
   if(!date||!time||!(Date.parse(date+'T'+time+':00+09:00')>Date.now())){
    $('amMessage').textContent='일본 시간 기준으로 앞으로 방문할 날짜와 시간을 골라 주세요.';return null;
   }
   return {date,time,station:station.title,mode,quantity,ref:shop.ref,cap:study.cap};
  }
  $('amSave').onclick=()=>{
   const x=details();if(!x)return;
   try{localStorage.setItem(storageKey,JSON.stringify(x))}
   catch{$('amMessage').textContent='저장이 차단됐어요. 캘린더 파일을 이용해 주세요.';return}
   plan=x;$('amExpired')?.remove();paint();$('amMessage').textContent='저장했어요. 다음에 열면 이 주문서가 첫 화면에 보여요.';
   $('amSave').textContent='저장한 일정 변경';
  };
  $('amCalendar').onclick=()=>{
   const x=details();if(!x)return;
   try{downloadMorningAlarm({...x,station:x.station+'역',shop:shop.name||candidate.label,url,order:order()});
    $('amMessage').textContent='다운로드한 일정 파일을 열어 등록해 주세요.'}
   catch{$('amMessage').textContent='파일을 받지 못했어요. 주문서와 방문 시간을 화면에 캡처해 주세요.'}
  };
 }
 function view(am){
  document.body.classList.remove('planning');
  $('travelPlan').hidden=true;press($('planOpen'),false);
  document.body.classList.toggle('amView',am);
  press($('amHome'),am);press($('amPlanner'),!am);
  window.dispatchEvent(new Event('resize'));
 }
 $('amHome').onclick=()=>{view(true);scrollTo(0,0)};
 $('amPlanner').onclick=$('amMore').onclick=()=>{view(false);scrollTo(0,0)};
 $('amStation').onclick=stationPicker;
 $('amRaise').onclick=()=>selectStation(station,mode,study.cap>350?350:higher);
 document.querySelectorAll('[data-am]').forEach(b=>b.onclick=()=>{mode=b.dataset.am;paint()});
 $('amRoute').onclick=route;$('amKeep').onclick=openPlan;
 selectStation(station,mode,plan?.cap||350);
 view(!location.hash);
 if(!location.hash&&typeof amFriendAccept==='function')amFriendAccept((index,key,cap,cups)=>{
  if(plots[index])moveTo(plots[index],key,cap,cups);
 });
})();
