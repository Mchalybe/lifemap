/* Share a public station and two public offers. No saved plans, user IDs or responses.
   The compact encoding keeps the choice out of preview text. It is not a secret. */
// Distances are individual walks from the same station, not a combined route.
function morningPair(row,cap,mine,friend,choice){
 const offers={price:row?.cheap,bean:row?.arabica};
 const same=mine===friend;
 const key=choice??(same?mine:row?.both?'bean':'price');
 if(![350,415].includes(cap)||![mine,friend,key].every(k=>['price','bean'].includes(k))||
    (same&&key!==mine)||!offers.price||!offers.bean||offers.price.ref===offers.bean.ref||
    !Object.values(offers).every(s=>Number.isFinite(s.price)&&s.price>0&&s.m>0&&s.m<=375))return null;
 const shop=offers[key],total=2*shop.price;
 const change=k=>({yen:shop.price-offers[k].price,metres:shop.m-offers[k].m});
 return {key,shop,total,same,mine:change(mine),friend:change(friend),
  excess:Math.max(0,shop.price-cap),both:shop.price<=cap&&shop.arabica};
}
(() => {
 const choose=(row,mode)=>mode==='bean'?row.arabica:row.cheap;
 const valid=(row,cap,mode)=>row&&[350,415].includes(cap)&&['bean','price'].includes(mode)&&
  row.cheap&&row.arabica&&row.cheap.ref!==row.arabica.ref&&
  [row.cheap,row.arabica].every(s=>Number.isFinite(s.price)&&s.price>0&&s.m>0&&s.m<=375);
 const price=s=>s.price+'엔'+(s.from?'부터':'');
 const distance=s=>'약 '+Math.ceil(s.m/75)+'분 · '+s.m+'m';
 const taste=s=>s.arabica?'아라비카 원두':'원두 미확인';
 function pack(row,cap,mode){
  const stamp=s=>[s.ref,s.b,s.price,s.m,+!!s.from,+!!s.arabica];
  const data=[1,row.title,cap,mode,stamp(row.cheap),stamp(row.arabica)];
  const bytes=new TextEncoder().encode(JSON.stringify(data));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 }
 function target(row,cap,mode){
  const url=new URL(location.protocol==='file:'?'https://mchalybe.github.io/lifemap/':location.href);
  url.username='';url.password='';url.hash='';url.search='';
  url.searchParams.set('coffee',pack(row,cap,mode));
  return url.href;
 }
 const heading=(row,cap)=>'<div class="cfMeta">'+esc(row.title)+'역 · 도보 5분 · 한 잔 예산 '+cap+'엔</div>';
 const sources=()=>'<small class="cfSource">'+amSources(false)+'</small>';
 const note='<small>역 대표점에서 출발하는 예상 거리예요. 따뜻한 소형 커피의 표시가로 계산해요. 시작가와 취급 여부는 지점마다 다를 수 있어요.</small>';
 function render(title,body){
  show(title,'<section id="cfPanel">'+body+'</section>');
  const h=$('heading');h.tabIndex=-1;h.focus({preventScroll:true});
 }
 function unavailable(text){
  render('아침 커피 고르기','<p>'+text+'</p><button class="cfMain" id="cfClose">내 조건으로 다시 찾기</button>');
  $('cfClose').onclick=()=>{modal.close();$('amStation').focus()};
 }
 function question(row,cap,mode,callback,preview){
  function reveal(key){
   const mine=choose(row,key),other=choose(row,key==='price'?'bean':'price');
   const otherLabel=key===mode?'다른 후보':'친구의 선택';
   let plan=morningPair(row,cap,key,mode);
   const change=({yen,metres})=>[
    yen?Math.abs(yen)+'엔 '+(yen>0?'더 내요':'절약'):'가격 동일',
    metres?Math.abs(metres)+'m '+(metres>0?'더 걸어요':'덜 걸어요'):'거리 동일'
   ].join(' · ');
   function result(s,name){
    return '<div class="cfShop"><small>'+name+'</small><b>'+esc(s.label)+'</b>'+
     '<div>'+link(s.url,price(s))+'<br>'+distance(s)+'</div><small>'+taste(s)+'</small></div>';
   }
   render(key===mode?'같은 커피를 골랐어요':'서로 다른 커피를 골랐어요',
    heading(row,cap)+'<div class="cfShops">'+result(mine,key===mode?'둘의 선택':'내 선택')+
    result(other,otherLabel)+'</div>'+
    (plan.same?'':'<div class="cfChoices" role="group" aria-label="함께 갈 곳 고르기">'+
     '<button data-cf-plan="price">예산 지키기</button><button data-cf-plan="bean">원두 지키기</button></div>')+
    '<div id="cfJoint" aria-live="polite" aria-atomic="true"></div>'+
    '<details class="cfOrder"><summary>두 잔 주문하기 · 일본어</summary><p lang="ja" id="cfJapanese"></p></details>'+
    (preview||plan.same?'':'<button class="cfMain" id="cfTogether"></button>')+
    '<button id="cfUse" class="'+(plan.same?'cfMain':'')+'">'+(preview?'링크 보내기로 돌아가기':plan.same?esc(mine.label)+' · 두 잔으로 보기 →':'내 선택 한 잔만 보기 →')+'</button>'+
    '<p class="cfNotice">'+(preview?'미리보기에서는 내가 보낸 선택과 비교해요.':'내 선택은 친구에게 자동으로 전송되지 않아요.')+'</p>'+note+sources());
   const toggles=$('cfPanel').querySelectorAll('[data-cf-plan]');
   function draw(){
    const {shop,total,same,excess,both}=plan;
    toggles.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cfPlan===plan.key)));
    const who=plan.key===key?'친구':'나';
    const delta=same?'둘 다 처음 선택 그대로예요.':who+'만 변경 · '+change(who==='친구'?plan.friend:plan.mine);
    const condition=both?'한 잔 예산과 아라비카를 모두 충족해요.':
     excess?'한 잔 예산을 '+excess+'엔'+(shop.from?' 이상':'')+' 넘어요.':'예산 안에 들지만 아라비카 여부는 미확인이에요.';
    const split=!same&&excess?'표시가 기준 분담 예시 · 예산을 고른 사람 '+cap+'엔 + 원두를 고른 사람 '+(total-cap)+'엔':'';
    $('cfJoint').innerHTML='<b>'+esc(shop.label)+' · 같은 메뉴 두 잔 '+total+'엔'+(shop.from?'부터':'')+'</b>'+
     '<span>'+distance(shop)+(shop.floor?' · '+esc(shop.floor):'')+'</span><p class="cfDelta">'+delta+'</p>'+
     '<small>'+condition+'</small>'+(split?'<small class="cfSplit">'+split+'</small>':'');
    $('cfJapanese').textContent=menus[0][lists[0].indexOf(shop.b)][4]+'を二つお願いします。';
    if(!preview&&!same){
     $('cfTogether').textContent=shop.label+' · 두 잔으로 보기 →';
    }
   }
   toggles.forEach(b=>b.onclick=()=>{plan=morningPair(row,cap,key,mode,b.dataset.cfPlan);draw()});
   draw();
   if(!preview&&!plan.same)$('cfTogether').onclick=()=>{modal.close();callback(row.index,plan.key,cap,2)};
   $('cfUse').onclick=()=>{if(preview){preview();return}modal.close();callback(row.index,key,cap,plan.same?2:1)};
  }
  const option=(key,n)=>{
   const s=choose(row,key);
   return '<button class="cfOffer" data-coffee-option="'+n+'"><b>'+n+'</b><span><strong>'+price(s)+'</strong>'+
    '<span>'+distance(s)+'</span><small>'+taste(s)+'</small></span><i aria-hidden="true">›</i></button>';
  };
  render('어느 커피를 고를래요?',heading(row,cap)+
   '<p>브랜드는 잠깐 가렸어요. 한 잔을 고르면 친구의 선택도 공개돼요.</p>'+
   option('price','A')+option('bean','B')+note+
   (preview?'<button class="cfBack" id="cfPreviewBack">보내기로 돌아가기</button>':'')+sources());
  $('cfPanel').querySelectorAll('[data-coffee-option]').forEach(b=>{
   b.onclick=()=>reveal(b.dataset.coffeeOption==='A'?'price':'bean');
  });
  if(preview)$('cfPreviewBack').onclick=preview;
 }
 window.amFriendOpen=({study,row,mode})=>{
  const cap=study.cap;
  if(!valid(row,cap,mode)){
   unavailable('가격과 원두 기준으로 서로 다른 두 매장의 가격과 거리가 확인되는 역에서만 비교할 수 있어요. 다른 역을 골라 보세요.');
   return;
  }
  const url=target(row,cap,mode),picked=choose(row,mode);
  function send(){
   render('친구는 뭘 고를까?',heading(row,cap)+
    '<p>내 선택은 <b>'+esc(picked.label)+' · '+price(picked)+'</b>예요. 친구가 커피를 고르면 함께 갈 곳과 두 잔 가격, 누가 얼마나 더 걸을지 볼 수 있어요.</p>'+
    '<button class="cfMain" id="cfCopy">비교 링크 복사</button>'+
    (typeof navigator.share==='function'?'<button id="cfShare">다른 앱으로 보내기</button>':'')+
    '<button id="cfPreview">친구 화면 미리보기</button>'+
    '<input id="cfUrl" aria-label="복사할 비교 링크" readonly hidden><small class="cfNotice" role="status" id="cfStatus"></small>'+
    '<small>링크를 받은 사람은 역과 커피 선택을 볼 수 있어요. 이름과 방문 일정은 담지 않아요.</small>'+sources());
   const address=$('cfUrl'),status=$('cfStatus');
   address.value=url;
   const fallback=()=>{address.hidden=false;address.focus();address.select();status.textContent='선택된 링크를 복사해 주세요.'};
   $('cfCopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(url);status.textContent='링크를 복사했어요.'}
    catch{fallback()}
   };
   if($('cfShare'))$('cfShare').onclick=async()=>{
    try{await navigator.share({title:'친구와 고르는 아침 커피',url})}
    catch(e){if(e.name!=='AbortError')fallback()}
   };
   $('cfPreview').onclick=()=>question(row,cap,mode,null,send);
  }
  send();
 };
 window.amFriendAccept=pickCallback=>{
  const params=new URLSearchParams(location.search),values=params.getAll('coffee');
  if(!values.length)return false;
  const token=values[0];
  let row,cap,mode;
  try{
   if(values.length!==1||!/^[\w-]{12,600}$/.test(token))throw Error();
   const raw=atob(token.replaceAll('-','+').replaceAll('_','/'));
   const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
   if(!Array.isArray(data)||data.length!==6||data[0]!==1||typeof data[1]!=='string')throw Error();
   const station=plots.find(p=>p.title===data[1]);
   cap=data[2];mode=data[3];
   if(!station||![350,415].includes(cap)||!['price','bean'].includes(mode))throw Error();
   row=morningData(station.city,cap).rows.find(r=>r.title===station.title);
  }catch{
   unavailable('비교 링크가 잘렸거나 지원하지 않는 형식이에요. 친구에게 새 링크를 요청해 주세요.');
   return false;
  }
  if(!valid(row,cap,mode)||pack(row,cap,mode)!==token){
   unavailable('공유할 때와 매장 정보가 달라졌거나 두 가게를 확인할 수 없어요. 새 링크로 다시 비교해 주세요.');
   return false;
  }
  question(row,cap,mode,pickCallback);
  return true;
 };
})();
