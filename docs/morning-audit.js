// Use the exact snapshot used for the headline, including its budget and tied leaders.
function amAuditOpen(d,onPick){
 const modes=[
  ['all','전체',d.total,()=>true],
  ['split','다른 곳',d.split,r=>r.split],
  ['both','한 곳',d.both,r=>!!r.both],
  ['overpay','가격 차',d.overpay,r=>r.overpay>0]
 ];
 const leaderNames=d.leaders.map(b=>labels[b]).join(' · ');
 const source='<small class="auditSource">'+amSources(false)+'</small>';
 show('역별 아침 커피',
  '<div id="amAuditList"><p class="auditLead">'+esc(d.area||'일본')+' '+d.total+'개 역 · 도보 '+d.mins+'분 · 한 잔 '+d.cap+'엔 이내</p>'+
  source+'<details class="auditGuide"><summary>어떤 매장을 비교했나요?</summary>'+
  '<p>역 대표점에서 분당 75m로 걸어가는 표본입니다. 역 내부 이동과 걸리는 시간을 확인할 수 없는 실내 경로는 제외했어요.</p>'+
  '<p>따뜻한 커피 소형 메뉴의 표시가를 비교해요. 해당 음료 안내에 아라비카가 명시된 경우만 세고, 표기가 없으면 미확인으로 둡니다. 매장별 가격과 취급 여부는 달라질 수 있어요.</p>'+
  '<p>각 조건에 맞는 곳 중 가격이 확인된 최저가를 먼저 고르고, 같은 가격이면 가까운 곳을 골라요. 두 조건을 한 매장에서 확인한 역은 ‘다른 곳’에서 제외해요.</p>'+
  (d.models?'<p>지도에 연결한 체인 중 일본 AI 언급 수가 가장 높은 체인은 '+esc(leaderNames)+'입니다. 공동 최다를 모두 포함해요. 가격 차는 최다 언급 후보의 최저 표시가가 예산 내 최저가보다 높은 역만 세요. 가격 미확인 매장은 차액 계산에서 뺍니다.</p>':'')+
  '</details><div class="auditTabs" role="group" aria-label="비교 조건">'+
  modes.map(([id,name,n])=>'<button data-audit-mode="'+id+'">'+name+'<b>'+n+'</b></button>').join('')+
  '</div><input type="search" aria-label="결과에서 역 찾기" placeholder="역 이름으로 찾기" autocomplete="off">'+
  '<p class="auditCount" role="status"></p><div class="auditRows"></div></div>');
 const root=$('amAuditList'),input=root.querySelector('input'),tabs=root.querySelectorAll('[data-audit-mode]');
 let mode='all';
 const clean=v=>v.normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/[역駅]$/u,'');
 const price=s=>s.price===null?'가격 미확인':s.price+'엔'+(s.from?'부터':'');
 function option(r,shop,label,key){
  if(!shop)return '<p class="auditMissing">'+label+' · 확인된 후보 없음</p>';
  const stop=plots[r.index].opts.find(s=>s.ref===shop.ref);
  const matches=shop.ref===r.both?.ref;
  if(matches)label='예산·아라비카 동시 충족';
  if(key&&r.top?.ref===shop.ref)label+=' · 최다 언급'+(shop.price===null?'':' 중 최저가');
  const ai=d.models?' · AI '+shop.n+'/'+d.models:'';
  return '<div class="auditShop'+(matches?' auditBoth':'')+'"><div><small>'+label+'</small><b>'+esc(shop.label)+' · '+link(shop.url,price(shop))+'</b>'+
   '<span>'+shop.m+'m'+ai+'</span></div>'+
   (key?'<button data-audit-pick="'+key+'" data-index="'+r.index+'" aria-label="'+esc(r.title+'역 '+label+' '+shop.label)+' 선택">선택 ›</button>':'')+
   (stop?.name?'<small lang="ja">'+esc(stop.name)+'</small>':'')+'</div>';
 }
 function row(r,index){
  const status=r.both?'한 곳에서 충족':r.split?'서로 다른 매장':r.cheap?'예산만 확인':r.arabica?'원두만 확인':'두 조건 미확인';
  const hint=mode==='overpay'?'+'+r.overpay+'엔':status;
  const same=r.cheap&&r.cheap.ref===r.arabica?.ref;
  const cheap=option(r,r.cheap,'예산 내 최저가','price');
  const bean=same?'':option(r,r.arabica,'아라비카 명시','bean');
  const selected=mode==='both'?bean+cheap:cheap+bean;
  const lead=r.top&&r.top.ref!==r.cheap?.ref&&r.top.ref!==r.arabica?.ref?option(r,r.top,r.top.price===null?'최다 언급':'최다 언급 중 최저가',''):'';
  const delta=r.overpay?'<p class="auditDelta">최다 언급 후보와의 표시가 차이<br>'+r.top.price+' − '+r.cheap.price+' = <b>'+r.overpay+'엔</b></p>':'';
  return '<details class="auditStop"'+(index===0?' open':'')+'><summary><b>'+esc((d.area?'':r.city+' ')+r.title)+'역</b><span>'+hint+'</span></summary>'+
   selected+lead+delta+(r.aiUnknown?'<small>가격 미확인인 최다 언급 매장도 있어요.</small>':'')+
   (r.extra>0?'<small>아라비카 표시가까지 예산을 '+r.extra+'엔 더 잡아야 해요.</small>':'')+
   (d.models&&(r.top||r.cheap||r.arabica)?source:'')+'</details>';
 }
 function render(){
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.auditMode===mode)));
  const term=clean(input.value),accept=modes.find(a=>a[0]===mode)[3];
  const rows=d.rows.filter(r=>accept(r)&&[r.title,plots[r.index].jp,r.city+r.title].some(v=>clean(v).includes(term)));
  root.querySelector('.auditCount').textContent=rows.length?rows.length+'개 역 · 역 이름을 눌러 비교하세요.':'일치하는 역이 없어요. 다른 조건을 선택해 보세요.';
  root.querySelector('.auditRows').innerHTML=rows.map(row).join('');
 }
 input.oninput=render;
 root.onclick=e=>{
  const toggle=e.target.closest('[data-audit-mode]');
  if(toggle){mode=toggle.dataset.auditMode;render();return}
  const b=e.target.closest('[data-audit-pick]');
  if(!b)return;
  modal.close();onPick(+b.dataset.index,b.dataset.auditPick);
 };
 render();
}
