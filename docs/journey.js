let activeHabit=0;
function quickProfile(i,b){
 const row=savedHabit(i,b);
 if(row&&!i){drink=row.drink;budget=row.budget}
 origin[i]=b;why[i]=row?row.tags.filter(n=>i||availableReasons().includes(n)):[...suggested(i,b)[0]];locks[i]='';topOnly=false;
 if(!f[i])f[i]=1;
 render();
}
// Narrow screens show the chosen category first. Keep every source with its shop.
function focusStops(i){
 const list=$('results'),toggle=$('otherStops');
 const rows=Array.from(list.querySelectorAll('.stop'));
 const active=list.querySelector('[data-store="'+i+'"]')?.closest('.stop');
 const narrow=matchMedia('(max-width:640px)');
 const identity=current.p.title+'|'+i;
 if(toggle.dataset.owner!==identity){
  toggle.dataset.owner=identity;
  toggle.setAttribute('aria-expanded','false');
 }
 function update(){
  const compact=narrow.matches&&active&&rows.length>1;
  const expanded=toggle.getAttribute('aria-expanded')==='true';
  toggle.hidden=!compact;
  for(const row of rows)row.hidden=!!compact&&!expanded&&row!==active;
  if(compact){
   list.prepend(active);
   toggle.textContent=expanded?'다른 업종 접기 ↑':'다른 '+(rows.length-1)+'개 업종도 보기 ↓';
  }else{
   rows.sort((a,b)=>Number(a.querySelector('[data-store]').dataset.store)-Number(b.querySelector('[data-store]').dataset.store));
   list.append(...rows);
  }
 }
 toggle.onclick=()=>{
  const expanded=toggle.getAttribute('aria-expanded')==='true';
  toggle.setAttribute('aria-expanded',String(!expanded));update();
  if(expanded)active?.scrollIntoView({block:'nearest'});
 };
 focusStops.remove?.();
 narrow.addEventListener('change',update);
 focusStops.remove=()=>narrow.removeEventListener('change',update);
 update();
}
function pinResult(){
 const i=activeHabit;reachBanner(i);focusStops(i);
 const s=current.stops[i];
 const brand=origin[i]||names[i],label=s?labels[s.b]:'미확인';
 const showSource=s?measurement(i,s.b):'';
 const ask=why[i];
 const meta=s?evaluate(i,s):null;
 const match=s?(!knownDrink(i,s.b)?'메뉴 미확인':!f[i]?'주간 횟수에서 제외됨':s.m>limit*75?'희망 거리 초과':!ask.length?'조건 지정 없음':meta.full?'모든 조건 일치':meta.hits+' / '+ask.length+' 조건 일치'):'조사 범위 밖';
 $('habitTabs').innerHTML=names.map((x,j)=>btn('habit',j,['카페','편의점','생활잡화','뷰티'][j],j===i)).join('');
 const homeBrands=anchorBrands(i);
 const visible=homeBrands.slice(0,3);
 if(origin[i]&&!visible.includes(origin[i]))visible[visible.length-1]=origin[i];
 $('fastBrands').innerHTML=visible.map(x=>btn('quick',x,(savedHabit(i,x)?'★ ':'')+esc(x),origin[i]===x)).join('')+'<button data-taste="'+i+'">더 보기 ＋</button>';
 $('fastWhy').innerHTML=reasons[i].map((reason,k)=>!i&&!availableReasons().includes(k)?'':btn('attribute',k,(ask.includes(k)?'✓ ':'')+(k===0&&!i?budget+'엔 이내':reason),ask.includes(k))).join('');
 $('fastCap').hidden=i!==0||!ask.includes(0);
 $('fastBudget').innerHTML=budgets.map(v=>'<option value="'+v+'">'+v+'엔</option>').join('');
 $('fastBudget').value=budget;
 renderCounter(i,s);front(i,s);
 $('taste').dataset.taste=i;
 $('personal').innerHTML='<div class="pair"><div><small>한국 단골</small><strong>'+esc(brand)+'</strong></div><span class="arrow">→</span><div><small>일본 후보</small><strong>'+label+'</strong></div><span class="verdict">'+match+'</span></div>'+
 (s?'<p class="hit">'+(ask.length?explain(i,s.b):'선택한 세부 조건이 없어요.')+' · '+s.m+'m</p>'+showSource:'<p>이 조건에 연결된 지점이 없어요. 다른 역이나 체인을 확인하세요.</p>')+
 '<button class="textAction" id="detailWhy">비교 근거와 다른 후보 보기 ›</button>'+nextOption(i,s)+(beforeTry?'<button data-undo>변경 전 조건으로 ↶</button>':'');
 if(locks[i]){
  $('personal').insertAdjacentHTML('afterbegin','<button id="unlockReach">'+labels[locks[i]]+' 지정 해제 ×</button>');
  $('unlockReach').onclick=()=>{locks[i]='';beforeTry=null;render();$('detailWhy').focus({preventScroll:true})};
 }
 $('detailWhy').onclick=()=>info(i,!!s);
 $('cityFinding').innerHTML=evidenceDifference();
 $('daily').innerHTML=(f[0]&&why[0].length?coffeeTradeoff():'')+compareAI(current);
 $('meter').innerHTML='<div><b>'+current.count+'회</b> 도보 '+limit+'분 내</div><div><b>'+current.kept+'회</b> 취향까지 일치</div>'+(live?'<button id="evidenceBtn"><b>'+current.supported+'회</b> AI 언급 기준 충족 ⓘ</button>':'');
 if(live)$('evidenceBtn').onclick=()=>show('내 일주일을 어떻게 계산했나요?',sourceNote()+current.stops.map((s,j)=>s&&f[j]?'<p><b>'+names[j]+' · 주 '+f[j]+'회</b> '+(s.m>limit*75?'시간 초과':!evaluate(j,s).full?'취향 일부 미충족':numbers(j,s.b).met?'언급 기준 충족':'언급 기준 미달')+measurement(j,s.b)+'</p>':'').join(''));
 $('seeTranslation').textContent=brand+' → '+label+'　결과 보기 ↓';
 $('chosenCity').textContent=city;
 $('tourTitle').textContent=current.p.title+'역에서의 일주일';
 $('when').textContent='주 '+sum()+'회 · 편도 '+limit+'분';
 $('quickTimes').innerHTML=[3,5,8,10,15].map(m=>btn('min',m,m+'분',m===limit)).join('');
 $('rankStart').textContent=selected?'선택한 역':'조건에 맞는 첫 번째 역';
 $('auto').hidden=!selected;
}
function personal(){pinResult()}
function ticket(){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d');
 const ink='#112f33',cream='#faf6ed',accent='#b8321b';
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function type(str,x,y,size,color=ink,weight=700,width=900){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px Pretendard, sans-serif';ctx.fillText(str,x,y,width);
 }
 rect(0,0,1080,1350,cream);rect(0,0,1080,16,accent);
 type('생활 번역기    /    JAPAN WALK PASS',64,99,30);
 ctx.fillStyle='#f85c35';ctx.beginPath();ctx.arc(938,112,60,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#54817b';ctx.beginPath();ctx.moveTo(763,201);ctx.lineTo(870,102);ctx.lineTo(902,102);ctx.lineTo(1030,201);ctx.fill();
 ctx.fillStyle='#fff9e8';ctx.beginPath();ctx.moveTo(870,102);ctx.lineTo(902,102);ctx.lineTo(942,133);ctx.lineTo(900,124);ctx.lineTo(883,147);ctx.lineTo(870,124);ctx.lineTo(837,133);ctx.fill();
 rect(740,198,284,7,ink);rect(800,162,160,36,ink);rect(813,188,140,5,accent);
 for(let i=0;i<8;i++)rect(810+18*i,168,12,12,cream);
 type(city+'  ·  '+current.p.title+'역',64,223,74,ink,780,660);
 type('편도 '+limit+'분 안에 주 '+current.kept+' / '+sum()+'회, 내 조건과 일치',64,300,42,accent);
 rect(64,350,952,3,ink);
 let y=430;
 current.stops.forEach((s,i)=>{
  if(!f[i])return;
  type((origin[i]||names[i])+'  →  '+(s?labels[s.b]:'미확인'),64,y,45,ink,750,680);
  type(s?s.m+'m':'—',802,y,41,accent,700,190);
  type('주 '+f[i]+'회 · '+(s?(s.m<=limit*75?'약 '+Math.ceil(s.m/75)+'분':'한도 초과')+'  '+explain(i,s.b):'확인된 매장 없음'),64,y+55,27,ink,500);
  rect(64,y+97,952,1,'#b6bcb6');y+=170;
 });
 const s=current.stops[0],price=s&&fact(s.b)[3];
 if(price&&f[0])type(drinks[drink]+' 주 '+f[0]+'잔 · '+(price*f[0]).toLocaleString()+'엔'+(s.b==='スターバックス'?'부터':''),64,1134,40);
 type('출처: GenRank.com  ·  '+(live?'한국 '+live.ko.run+'  /  일본 '+live.ja.run:'공개 질문 표본'),64,1218,26);
 type('© OpenStreetMap contributors  ·  역 기준 예상 거리  ·  영업 및 지점 가격 별도 확인',64,1272,22,ink,500);
 return canvas;
}
function openTicket(){
 show('내 일본 생활권 카드','<div id="ticketPreview"></div><div class="apply"><button id="savePNG" class="solid">카드 저장 ↓</button><button id="copyURL">조건 링크 복사</button></div><small>숙소 좌표와 주소는 카드나 링크에 포함하지 않아요.</small>');
 const c=ticket();$('ticketPreview').append(c);
 $('savePNG').onclick=()=>c.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='생활번역기-'+current.p.title+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 });
 if(location.protocol==='file:'){$('copyURL').textContent='여행 메모 저장';$('copyURL').onclick=()=>$('save').click()}
 else $('copyURL').onclick=async()=>{
  const url=location.href.split('#')[0]+snapshot();
  try{await navigator.clipboard.writeText(url);$('copyURL').textContent='복사 완료'}catch{show('공유 주소','<input readonly aria-label="공유 주소" value="'+esc(url)+'" onclick="this.select()">')}
 };
}
function startJourney(){
 startFront();
 $('share').onclick=openTicket;
 $('seeTranslation').onclick=()=>document.querySelector('.mapbox').scrollIntoView({block:'start'});
 $('fastBudget').onchange=()=>{beforeTry=null;budget=+$('fastBudget').value;render()};
 $('chosenCity').onclick=()=>$('allCities').click();
 $('auto').onclick=()=>{selected='';render()};
 $('stayJump').onclick=()=>{
  const kit=$('stayKit');kit.open=true;
  kit.querySelector('summary').focus({preventScroll:true});
  kit.scrollIntoView({block:'start'});
 };
 $('myWeek').onclick=()=>{$('details').open=true;$('details').scrollIntoView({block:'start'})};
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('cup'in d)return changeDrink(+d.cup);
  if('habit'in d){activeHabit=+d.habit;pinResult();remember()}
  if('quick'in d)quickProfile(activeHabit,d.quick);
  if('attribute'in d){
   const a=why[activeHabit],n=+d.attribute;
   if(a.includes(n))a.splice(a.indexOf(n),1);else a.push(n);
   if(!f[activeHabit])f[activeHabit]=1;render()
  }
 });
}
