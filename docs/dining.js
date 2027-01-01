// Korean use cases are editable examples. Japanese prices are menu examples for one person.
const diningMenus={...moreDishes,
 'すき家':['스키야','규동 보통','牛丼の並盛',480,'덮밥','https://www.sukiya.jp/menu/in/gyudon/100100/'],
 '松屋':['마쓰야','소고기 덮밥 보통','牛めしの並盛',480,'덮밥','https://www.matsuyafoods.co.jp/matsuya/menu/gyumeshi/gyumeshi_hp_261013.html'],
 '吉野家':['요시노야','규동 보통','牛丼の並盛',498,'덮밥','https://www.yoshinoya.com/menu/gyudon/gyu-don/'],
 'かつや':['가쓰야','돈가스 덮밥 우메','カツ丼の梅',682,'돈가스','https://www.arclandservice.co.jp/katsuya/menu/'],
 'やよい軒':['야요이켄','돼지고기 생강구이 정식','しょうが焼定食',null,'정식','https://www.yayoiken.com/menu_list/'],
 '丸亀製麺':['마루가메 제면','가케우동 보통','かけうどんの並',390,'면','https://jp.marugame.com/menu/udon/kake/'],
 '餃子の王将':['교자노오쇼','군만두 6개 단품','餃子',null,'만두','https://www.ohsho.co.jp/menu/'],
 '日高屋':['히다카야','중화소바','中華そば',420,'면','https://hidakaya.hiday.co.jp/hits/ja/menu/1/detail/1.html'],
 'モスバーガー':['모스버거','피시버거 단품','フィッシュバーガー',430,'버거','https://www.mos.jp/menu/category/?c_id=1']
};
function reviewed(q,s){
 const r=window.routeReview?.[q.title];
 return r?.ref===s.ref?r:null;
}
function approach(q,s){
 const r=reviewed(q,s);
 if(!r)return s.m+'m · 약 '+Math.ceil(s.m/75)+'분';
 return r.indoor?'시간 미확인':s.m+'m · 우회 추정';
}
function approachNote(q,s){
 const r=reviewed(q,s);
 if(!r)return '';
 return '<aside class="approach">'+esc(r.note)+(r.url?' '+link(r.url,'안내 확인 ↗'):'')+'<details><summary>경로 오차 확인</summary>역 대표점에서 직선 '+r.direct+'m, 보행망 우회 '+r.distance+'m입니다. 역과 길 사이 '+r.stationGap+'m, 길과 매장 사이 '+r.shopGap+'m는 추정 연결입니다.'+(r.edgeModel!==r.distance?' 길 중간에 연결하면 '+r.edgeModel+'m로 달라져요.':'')+' 실제 출구와 층간 이동은 확인이 필요해요.</details></aside>';
}
const foodDefaults={kind:'전체',cap:700,people:1,order:'취향순',walk:5,tags:[],profile:0};
let dinner={...foodDefaults};
try{
 const a=JSON.parse(localStorage.getItem('life:meal'));
 if(a&&['전체',...Object.values(diningMenus).map(r=>r[4])].includes(a.kind)&&[500,700,900,1200].includes(a.cap)&&[1,2,3,4].includes(a.people)&&['취향순','거리순','가격순','AI 언급순'].includes(a.order)&&[3,5,8,10,15].includes(a.walk))dinner={kind:a.kind,cap:a.cap,people:a.people,order:a.order,walk:a.walk,tags:traitOptions(a.kind).filter(t=>Array.isArray(a.tags)&&a.tags.includes(t)),profile:Number.isInteger(a.profile)&&mealProfiles[a.profile]?a.profile:0};
}catch{}
// Never substitute another region's menu if the local price or the catalogue is missing.
function regionalDish(q,brand){
 const dish=diningMenus[brand];
 if(brand!=='餃子の王将'&&brand!=='やよい軒')return dish;
 const item=window.foodPrices?.find(p=>p.brand===brand&&p.group==='meal'&&window.priceApplies?.(p,q));
 return item?[dish[0],dish[1],dish[2],item.yen,dish[4],item.url]:dish;
}
function dinnerRows(p,pref=dinner){
 const rows=[];
 for(const q of [p,...plots.filter(o=>o!==p&&o.city===p.city)]){
  for(const s of window.MEALS?.[q.title]||[]){
   const dish=s.b==='ちゃんぽん亭'&&s.name.includes('ビエラ大津店')?['오미 짬뽄테이','채소 짬뽄','近江ちゃんぽん',770,'면','https://tabelog.com/shiga/A2501/A250101/25008360/dtlmenu/']:regionalDish(q,s.b);
   if(!dish||pref.kind!=='전체'&&dish[4]!==pref.kind)continue;
   const ok=!reviewed(q,s)?.indoor&&dish[3]!=null&&s.m<=pref.walk*75&&dish[3]<=pref.cap;
   const tier=q===p?(ok?0:2):(ok?1:3);
   const hits=flavorHits(s.b,pref);
   rows.push({q,s,dish,tier,ok,hits,ai:foodSignal(s.b)});
  }
 }
 const seen=new Set();
 const group=r=>(r.q===p?"here:":"other:")+r.s.b;
 return rows.sort((a,b)=>a.tier-b.tier||
 (pref.order==='취향순'?b.hits.length-a.hits.length:0)||
 (pref.order==='AI 언급순'&&foodSignals[pref.kind]?(b.ai?.n??-1)-(a.ai?.n??-1):0)||
 (pref.order==='가격순'?(a.dish[3]??Infinity)-(b.dish[3]??Infinity):0)||a.s.m-b.s.m||a.dish[3]-b.dish[3])
 .filter(r=>!seen.has(group(r))&&seen.add(group(r)));
}
function openDinner(){
 show('오늘은 어디서 먹을까요?', '<div id="dinner"><p id="dinnerAt"></p><div id="mealKinds"></div><div id="mealTags"></div><details id="mealOptions"><summary></summary><div id="mealFields"></div><label class="hereOnly"><input type="checkbox" id="onlyHere"> 이 역에서 출발하는 후보만 보기</label><button id="applyMeal">결과 보기 ↓</button></details><div id="mealCount" role="status"></div><div id="mealInsight"></div><div id="mealRows"></div><div id="mealSources"></div></div>');
 const here=current.p;
 const habits=mealProfiles;
 $('dinnerAt').insertAdjacentHTML('afterend','<label id="mealHabit">한국 단골 예시<select>'+habits.map(([t],k)=>'<option value="'+k+'">'+t+'</option>').join('')+'</select></label>');
 $('dinnerAt').textContent=city+' · '+here.title+'역 출발';
 const fields=[['cap','1인 예산',[500,700,900,1200],'엔'],['people','인원',[1,2,3,4],'명'],['walk','편도',[3,5,8,10,15],'분'],['order','정렬',['취향순','거리순','가격순','AI 언급순'],'']];
 $('mealFields').innerHTML=fields.map(([key,t,a,u])=>'<label>'+t+'<select data-dining="'+key+'">'+a.map(v=>'<option value="'+v+'" '+(v===dinner[key]?'selected':'')+'>'+v+u+'</option>').join('')+'</select></label>').join('');
 const kinds=['전체','덮밥','돈가스','면','정식','만두','버거','양식'];
 $('mealKinds').innerHTML=kinds.map(v=>btn('kind',v,v,dinner.kind===v)).join('');
 function draw(){
  const aiOpt=$('mealFields').querySelector('[value="AI 언급순"]');
  aiOpt.disabled=!foodRecord(foodSignals[dinner.kind]);
  if(aiOpt.disabled&&dinner.order==='AI 언급순')dinner.order='취향순';
  aiOpt.parentElement.value=dinner.order;
  $('mealTags').innerHTML=(dinner.kind==='전체'?'':'<b>좋아하는 이유</b>'+traitOptions(dinner.kind).map(t=>btn('flavor',t,(dinner.tags.includes(t)?'✓ ':'')+t,dinner.tags.includes(t))).join(''));
  const results=dinnerRows(here).filter(x=>!$('onlyHere').checked||x.q===here);
  const local=results.filter(r=>r.tier===0);
  const best=local[0],cheap=local.slice().sort((a,b)=>a.dish[3]-b.dish[3]||a.s.m-b.s.m)[0];
  let comparison='';
  if(best?.ai&&foodSignals[dinner.kind]){
   const leader=local.slice().sort((a,b)=>b.ai.n-a.ai.n||a.s.m-b.s.m)[0];
   const other=leader!==best?leader:cheap!==best?cheap:local.find(r=>r!==best);
   if(other){
    const gap=(best.dish[3]-other.dish[3])*dinner.people,walkGap=best.s.m-other.s.m;
    const price=gap?cash(Math.abs(gap))+(gap>0?' 비싸요':' 저렴해요'):'표시가가 같아요';
    comparison='<div class="foodTrade"><b>'+best.dish[0]+'와 '+other.dish[0]+' 중 고른다면?</b><p>'+best.dish[0]+' 쪽이 '+(walkGap?Math.abs(walkGap)+'m '+(walkGap>0?'멀고':'가깝고'):'같은 거리이고')+' '+dinner.people+'인 기준 '+price+'.</p><small>'+link(best.ai.url,'출처: GenRank.com · 일본 '+best.ai.label+' 원문')+' · 측정 주 '+esc(best.ai.week)+'<br>'+best.dish[0]+' '+best.ai.n+'/'+best.ai.total+'　'+other.dish[0]+' '+other.ai.n+'/'+other.ai.total+'</small></div>';
   }
  }
  $('mealInsight').innerHTML=comparison+mealInsight(here,dinner);
  $('mealRows').after($('mealInsight'));
  const n=results.filter(x=>!x.tier).length;
  if(!n&&results.some(x=>x.q===here&&reviewed(here,x.s)?.indoor)){
   results.sort((a,b)=>Number(b.q===here&&!!reviewed(here,b.s)?.indoor)-Number(a.q===here&&!!reviewed(here,a.s)?.indoor));
  }
  for(const el of $('mealKinds').children)el.setAttribute('aria-pressed',el.dataset.kind===dinner.kind);
  $('mealCount').textContent=n?here.title+'역에서 조건에 맞는 체인 '+n+'곳 · 총예산 '+cash(dinner.people*dinner.cap):results[0]?.q===here&&reviewed(here,results[0].s)?.indoor?'이 역의 후보는 도보 시간을 확인할 수 없어요. 지점 안내를 먼저 확인하세요.':results.some(x=>x.tier===1)?'이 역에서는 조건이 맞지 않아 같은 도시의 다른 역을 먼저 보여드려요.':results.length?'조건에 맞는 곳을 확인하지 못했어요. 아래 후보의 시간과 예산을 확인하세요.':'이 범위에서 해당 메뉴의 지점을 확인하지 못했어요. 다른 메뉴나 도시를 골라 보세요.';
  $('mealOptions').querySelector('summary').textContent=dinner.people+'명 · '+cash(dinner.cap)+'/인 · '+dinner.walk+'분 · '+dinner.order+($('onlyHere').checked?' · 이 역만':'')+'  ▾';
  $('applyMeal').onclick=()=>{$('mealOptions').open=false;($('dishJump')||$('mealOptions').querySelector('summary')).focus()};
  const first=results[0];
  if(first){
   const jump=document.createElement('button');jump.id='dishJump';
   jump.textContent=(first.tier===0?'첫 추천':first.tier===1?'다른 역':'조건 확인')+' · '+(first.q!==here?first.q.title+'역 · ':'')+first.dish[0]+' '+approach(first.q,first.s)+' · '+foodPrice(first.dish,dinner.people)+' ↓';
   jump.onclick=()=>{const article=$('mealRows').firstElementChild;article.tabIndex=-1;article.focus({preventScroll:true});article.scrollIntoView({block:'start'})};
   $('mealCount').append(jump);
  }
  $('mealRows').innerHTML=results.map(({q,s,dish:d,tier,hits,ai},k)=>{
   const [chain,title,jp,price,category,url]=d;
   const cond=[q!==here?esc(q.title)+'역에서 출발':esc(here.title)+'역 · 현재 선택',reviewed(q,s)?.indoor?'도보 시간 미확인':s.m>75*dinner.walk?'도보 한도 초과':'',s.detour>2.2&&s.m>180?'우회 경로 · 입구 확인':'',price==null?'예산 충족 미확인':price>dinner.cap?'1인 '+cash(price-dinner.cap)+' 초과':''].filter(Boolean);
   const phrase=price==null?jp+'はありますか？ おいくらですか？':jp+'を'+['','一つ','二つ','三つ','四つ'][dinner.people]+'お願いします。';
   return '<article class="eat">'+(cond.length?'<small class="mealFlag">'+cond.join(' · ')+'</small>':'')+
    '<div><b>'+chain+'</b><strong>'+foodPrice(d,dinner.people)+'</strong></div><div><span>'+title+' × '+dinner.people+'</span><span>'+approach(q,s)+'</span></div>'+approachNote(q,s)+
    (dinner.tags.length?'<p class="foodFit">'+hits.length+'/'+dinner.tags.length+' 일치 · '+(hits.join(' · ')||'선택한 특징 미확인')+(hits.length<dinner.tags.length?' / 미확인 '+dinner.tags.filter(t=>!hits.includes(t)).join(' · '):'')+'</p>':'')+
    (ai?'<small>'+link(ai.url,'출처: GenRank.com · 일본 '+ai.label+' 원문')+' '+ai.n+'/'+ai.total+' · '+esc(ai.week)+'</small>':'')+
    '<small>'+esc(s.name)+' · '+link(url,url.includes('tabelog.com')?'지점 메뉴':'메뉴 자료')+' · '+link('https://www.openstreetmap.org/'+s.ref,'지점')+'</small>'+
    '<details class="sayFood"><summary>일본어 주문표</summary><p lang="ja">'+phrase+'</p><button data-mealfile="'+k+'">주문표와 길 저장 ↓</button></details>'+
    '<div><button data-eat="'+k+'">지도에 경로 표시</button>'+link(pano(s.ll),'거리뷰')+link(walk(q,s),'길찾기')+'</div></article>';
  }).join('');
  if($('mealRows').firstElementChild)$('mealRows').firstElementChild.after($('mealInsight'));
  $('mealSources').innerHTML='<small>세금 포함 매장 식사 표시가 예시 · 같은 메뉴를 인원수만큼 계산해요. 교자노오쇼는 권역별 가격을, 야요이켄은 도쿄에서만 확인한 가격을 써요. 지점별 가격·심야 할증·휴무·실제 판매는 현장에서 확인하세요. 메뉴 특징은 대표 메뉴 기준이며 가격 미확인 시 주문표로 가격을 문의해요. 역마다 체인별 한 지점, 편도 1,400m 이내 표본입니다. 식당은 기존 네 업종의 주간 방문 점수와 별도로 계산해요. <a href="meals.js" download>© OpenStreetMap contributors · 경로 자료</a></small>';
  $('mealRows').onclick=e=>{
   const el=e.target.closest('button');if(!el)return;
   const r=results[+(el.dataset.eat??el.dataset.mealfile)];if(!r)return;
   const {s,q,dish:d}=r;
   if(el.hasAttribute('data-mealfile'))return download(d[0]+'-order.txt',[q.title+'역 '+s.name,reviewed(q,s)?.note||'예상 보행 경로',reviewed(q,s)?.url||'',el.parentElement.querySelector('p').textContent,foodPrice(d,dinner.people)+' · 지점 가격 확인',d[5],walk(q,s),pano(s.ll),'© OpenStreetMap contributors'].join('\n'));
   modal.close();if($('stage').classList.contains('full'))$('expand').click();selected=q.title;beforeTry=null;render();atlas.meal(q,s,d[0],()=>openDinner());
  };
  try{localStorage.setItem('life:meal',JSON.stringify(dinner))}catch{}
 }
 $('onlyHere').onchange=draw;
 const habit=$('mealHabit').querySelector('select');
 habit.value=dinner.profile;
 $('mealTags').onclick=e=>{
  const b=e.target.closest('[data-flavor]');if(!b)return;
  const t=b.dataset.flavor;
  dinner.tags=dinner.tags.includes(t)?dinner.tags.filter(v=>v!==t):[...dinner.tags,t];
  dinner.order='취향순';draw();$('mealTags').querySelector('[data-flavor="'+t+'"]').focus({preventScroll:true});
 };
 habit.onchange=()=>{
  const [,kind,cap,tags]=habits[+habit.value];dinner.profile=+habit.value;dinner.tags=[...tags];dinner.order="취향순";dinner.kind=kind;dinner.cap=cap;
  $('mealFields').querySelector('[data-dining="cap"]').value=cap;draw();
 };
 $('mealKinds').onclick=e=>{const el=e.target.closest('[data-kind]');if(el){habit.value='0';dinner.profile=0;dinner.tags=[];dinner.kind=el.dataset.kind;draw()}};
 $('mealFields').onchange=e=>{const key=e.target.dataset.dining;dinner[key]=key==='order'?e.target.value:+e.target.value;draw()};
 draw();
}
