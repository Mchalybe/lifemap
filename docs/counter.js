const icons=[
 '<path d="M8 16h25v10a11 11 0 0 1-11 11h-3A11 11 0 0 1 8 26Z" fill="#fffbf1"/><path d="M33 18h3a6 6 0 0 1-4 12M15 11q-3-3 0-7m7 7q-3-3 0-7M6 39h33"/>',
 '<path d="M10 11h25l-3 29H14Z" fill="#fffcf2"/><path d="M13 21h20l-2 17H15Z" fill="#9b5832" stroke="none"/><path d="M19 17l5 2-2 5-5-2zm7 7 4 2-2 4-4-2z" fill="white"/><path d="M27 13l2-9h8M8 11h29"/>',
 '<path d="M10 11h25l-3 29H14Z" fill="#fffcf2"/><path d="M13 21h20l-2 17H15Z" fill="#e2ae79" stroke="none"/><path d="M14 28q10-4 18 1M27 13l2-9h8M8 11h29"/><ellipse cx="11" cy="35" rx="6" ry="4" fill="#d4e4a3"/>'
];
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 46 44" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const words=[[],['お弁当','おにぎり','フライドチキン','デザート','店内で淹れるコーヒー','ソフトクリーム'],['収納用品','キッチン用品','手芸用品','文房具'],['化粧品','日用品','食品','プライベートブランドの商品']];
function orderLine(i,b){
 if(!i)return orderText(b);
 const items=why[i].map(k=>words[i][k]);
 return items.length?items.join('、')+'を探しています。売り場はどこですか？':'';
}
function counterOptions(i){
 return current.p.opts.filter(s=>s.g===i&&choices[i].some(c=>c.b===s.b)).sort((a,b)=>orderStores(i,a,b));
}
function savedHabit(i,name){
 if(!name)return null;
 try{
  const row=JSON.parse(localStorage.getItem('life:habit:'+i+':'+name));
  if(!row||!Array.isArray(row.tags)||!row.tags.every(n=>Number.isInteger(n)&&n>=0&&n<reasons[i].length))return null;
  if(!i&&(!budgets.includes(row.budget)||![0,1,2].includes(row.drink)))return null;
  return row;
 }catch{return null}
}
function renderSave(i){
 const name=origin[i],el=$('saveHabit');el.hidden=!name;
 if(!name)return;
 const row=savedHabit(i,name);
 const same=row&&(!i?row.budget===budget&&row.drink===drink:true)&&String([...row.tags].sort())===String([...why[i]].sort());
 el.innerHTML='<button id="keepHabit">'+(same?'★ 저장됨 · 삭제':row?'☆ 이 취향으로 업데이트':'☆ 내 취향 저장')+'</button><small role="status" id="habitState">'+(row?'다음에 '+esc(name)+' 선택 시 자동 적용':'이 브라우저에만 저장')+'</small>';
 $('keepHabit').onclick=()=>{
  const key='life:habit:'+i+':'+name;
  try{
   if(same)localStorage.removeItem(key);
   else localStorage.setItem(key,JSON.stringify({tags:why[i],drink,budget}));
   renderSave(i);weekly(i);$('keepHabit').focus({preventScroll:true});
   $('habitState').textContent=same?'저장한 취향을 지웠어요.':'다음에 '+name+' 선택 시 자동 적용';
  }catch{$('habitState').textContent='저장할 수 없어요. 브라우저 설정을 확인하세요.'}
 };
}
function renderCounter(i,s){
 renderSave(i);weekly(i);
 $('cups').hidden=!!i;
 if(!i)$('cups').innerHTML=drinks.map((d,k)=>btn('cup',k,icon(k)+d,k===drink)).join('');
 const entry=suggested(i,origin[i]);
 $('originNote').innerHTML=esc(entry[1])+(entry[2]?' '+link(entry[2],'브랜드 자료'):'')+(!i&&askDecaf()?'<br><b>예산은 디카페인 변경료를 제외한 기본 가격으로 비교해요.</b>':'');
 const holder=$('counter');
 const opts=counterOptions(i);
 holder.innerHTML=(opts.length?'<button id="duel">이 역의 '+opts.length+'개 매장 비교하기 ↗</button>':'')+
 (s&&orderLine(i,s.b)?'<button id="japanese">'+(i?'일본어로 물어보기':'일본어 주문표')+' ›</button>':'');
 if($('duel'))$('duel').onclick=()=>compareCounter(i,s||opts[0],opts);
 if($('japanese'))$('japanese').onclick=()=>showOrder(i,s);
}
function showOrder(i,s){
 const phrase=orderLine(i,s.b);
 show(i?'매장에서 보여 주세요':'일본어 주문표','<article class="orderSlip"><div class="slipHead">'+esc(current.p.title)+'역　/　'+labels[s.b]+'</div><p lang="ja">'+esc(phrase)+'</p><strong>'+(i?why[i].map(k=>reasons[i][k]).join(' · ')+' 매대가 어디인가요?':drinks[drink]+' 작은 사이즈 한 잔'+(phrase.includes('ディカフェ')?' · 디카페인 가능 시에만 주문':''))+'</strong><hr><div>'+sources(s.b)+'</div><small>'+(i?'취급 여부와 재고는 현장에서 확인하세요.':'표시가는 기본 음료 기준이에요. 변경 요금이 추가될 수 있어요.')+'</small></article><button id="copyPhrase" class="solid">일본어 복사</button><div id="copyState" role="status"></div>');
 $('copyPhrase').onclick=async()=>{
  try{await navigator.clipboard.writeText(phrase);$('copyState').textContent='복사했어요.'}
  catch{const r=document.createRange();r.selectNodeContents(document.querySelector('.orderSlip p'));const selection=getSelection();selection.removeAllRanges();selection.addRange(r);$('copyState').textContent='선택한 문장을 길게 누르거나 Ctrl+C로 복사하세요.'}
 };
}
function compareCounter(i,a,opts){
 const other=opts.filter(o=>o.b!==a.b);
 const pick=(s,side)=>{
  const hits=fit(i,s.b),cost=fact(s.b)[3];
  return '<article class="slip"><small>'+side+'</small><h3>'+labels[s.b]+'</h3><b>'+s.m+'m · '+Math.ceil(s.m/75)+'분</b><small>'+(s.m>limit*75?'희망 시간 초과':'도보 범위 안')+'</small>'+
   (!i?'<strong>'+(cost?cost+'엔'+(s.b==='スターバックス'?'부터':''):'가격 미확인')+'</strong>':'')+
   '<hr>'+why[i].map(k=>'<div class="'+(hits.includes(k)?'yes':'unknown')+'">'+(hits.includes(k)?'✓ ':'— ')+(!i&&!k?budget+'엔 이내':reasons[i][k])+'</div>').join('')+
   (live?'<p>AI 언급 '+numbers(i,s.b).n+'/'+live.ja.list[i].models+'</p>':'')+link(fact(s.b)[2],'공식 자료')+'<button class="solid" data-pinchain="'+esc(s.b)+'">'+labels[s.b]+' 지정</button></article>';
 };
 function display(b){
  const visits=f[i]||1;
  const delta=b?(b.m-a.m)*visits:0,x=fact(a.b)[3],y=b&&fact(b.b)[3];
  const diff=(n,u)=>n===0?u+' 차이 없음':Math.abs(n).toLocaleString('ko-KR')+u+(n>0?' 증가':' 감소');
  const line=b?labels[a.b]+' → '+labels[b.b]+' · '+(f[i]?'주 '+visits+'회':'1회 가정')+'<br>편도 합계 '+diff(delta,'m')+(!i&&x&&y?' · 표시가 '+diff((y-x)*visits,'엔'):''):'이 역에 연결된 후보는 한 곳이에요.';
  show(current.p.title+'역 · '+(i?names[i]:drinks[drink]),'<div class="bill">'+(other.length?'<label>비교할 매장 <select id="otherChain">'+other.map((o,k)=>'<option value="'+k+'" '+(o===b?'selected':'')+'>'+labels[o.b]+' · '+o.m+'m</option>').join('')+'</select></label>':'')+
  '<p class="balance" role="status">'+line+'</p><div class="slips">'+pick(a,'기준')+(b?pick(b,'대안'):'')+'</div><small>✓ 확인　— 초과 또는 미확인 · 역에서 편도 기준. '+(!i?'소형 기본 표시가 기준이며 지점·용량·변경 요금에 따라 달라요. ':'')+'매장을 지정하면 최다 언급 제한보다 우선해요.'+(!f[i]?' 주 1회로 추가돼요.':'')+'</small>'+
  (live?'<p>'+link(questionURL('ja',i),'출처: GenRank.com')+' · '+esc(live.ja.list[i].week)+'</p>':'')+'</div>');
  if($('otherChain'))$('otherChain').onchange=()=>{display(other[+$('otherChain').value]);$('otherChain').focus()};
  for(const button of document.querySelectorAll('[data-pinchain]'))button.onclick=()=>{
   selected=current.p.title;locks[i]=button.dataset.pinchain;if(!f[i])f[i]=1;beforeTry=null;modal.close();render();$('unlockReach').focus();
  };
 }
 display(other[0]);
}
function changeDrink(k){
 if(k===drink)return;
 drink=k;beforeTry=null;
 why[0]=why[0].filter(n=>availableReasons().includes(n));
 if(!f[0])f[0]=1;
 render();document.querySelector('[data-cup="'+k+'"]').focus({preventScroll:true});
}
