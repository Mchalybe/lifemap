// Count each station once per chain. Different stations can share a shop.
function reachData(i,area=city,mins=limit){
 if(!live||!choices[i].length)return null;
 const stations=plots.filter(p=>p.city===area);
 if(!stations.length)return null;
 const rows=choices[i].map(({b,v})=>{
  const near=[];
  for(const p of stations){
   const s=p.opts.find(o=>o.b===b&&o.m<=mins*75);
   if(s)near.push({p,s});
  }
  near.sort((x,y)=>x.s.m-y.s.m);
  return {b,v,near,n:near.length};
 }).sort((a,b)=>b.v-a.v||b.n-a.n);
 const top=rows[0],wide=[...rows].sort((a,b)=>b.n-a.n||b.v-a.v)[0];
 const extra=wide.near.filter(x=>!rows.some(r=>r.v===top.v&&r.near.some(y=>y.p===x.p)));
 return {top,wide,extra,rows,size:stations.length,models:live.ja.list[i].models};
}
function reachLine(d,mins=limit){
 const {top,wide,size}=d;
 if(!wide.n)return '조사한 '+size+'개 역에서 '+mins+'분 내 후보를 찾지 못했어요';
 if(wide!==top)return 'AI '+top.v+'곳이 언급한 '+labels[top.b]+' '+top.n+'개 역 · '+wide.v+'곳이 언급한 '+labels[wide.b]+' '+wide.n+'개 역';
 return labels[top.b]+' · AI '+top.v+'/'+d.models+'곳 언급 · '+size+'개 역 중 '+top.n+'곳에서 도보 '+mins+'분 이내';
}
function reachBanner(i){
 const d=reachData(i),el=$('reach');
 renderLens(i);
 if(live){
  $('status').innerHTML=originLinks(i)+(window.SYNC_ERROR?' · 갱신 실패 · 마지막 정상 자료를 표시해요.':'');
 }
 el.hidden=!d;
 if(!d)return;
 el.innerHTML='<button id="explore"><strong>'+city+' · 도보 '+limit+'분</strong><span>'+reachLine(d)+'</span><b>역 찾기 ›</b></button>';
 $('explore').onclick=()=>exploreReach(i);
}
function exploreReach(i,mins=limit){
 const d=reachData(i,city,mins);
 if(!d)return;
 const {top,wide,extra,rows,size,models}=d;
 const bar=(n,max,text)=>'<span class="reachBar"><i style="width:'+100*n/max+'%"></i><b>'+text+'</b></span>';
 const line=extra.length?labels[wide.b]+'까지 보면 최다 언급 체인으로 닿지 않는 역 '+extra.length+'곳이 더 있어요.':reachLine(d,mins);
 const body=rows.map(r=>{
  const hits=fit(i,r.b).length;
  return '<details class="reachRow"><summary><span>'+labels[r.b]+(r.v===top.v?'<small>최다 언급</small>':'')+'</span>'+bar(r.v,models,r.v+'/'+models)+bar(r.n,size,r.n+'/'+size)+'<span>⌄</span></summary>'+
   '<p>'+esc(fact(r.b)[1])+(why[i].length?' · 내 조건 '+hits+'/'+why[i].length+'개 확인':'')+' '+link(fact(r.b)[2],'공식 자료')+'</p>'+
   (r.n?r.near.map(({p,s})=>'<button class="reachPick" data-reach="'+plots.indexOf(p)+'" data-chain="'+esc(r.b)+'"><span>'+esc(p.title)+'역'+(extra.some(x=>x.p===p)&&r===wide?' <small>추가</small>':'')+'</span><b>'+s.m+'m · '+Math.ceil(s.m/75)+'분 ›</b></button>').join(''):'<p>시간을 늘리거나 다른 체인을 열어 보세요.</p>')+'</details>';
 }).join('');
 show(city+' · '+names[i]+' 찾기','<div class="reachSheet"><div class="reachTimes">'+[3,5,8,10,15].map(m=>btn('radius',m,m+'분',mins===m)).join('')+'</div>'+proofPanel(i,mins)+'<p class="reachLead">'+line+'</p><div class="reachLegend"><b>체인 선택</b><b>AI 언급</b><b>도보 가능 역</b></div>'+body+
 '<p>역을 누르면 '+mins+'분 기준과 해당 체인이 적용돼요.'+(!f[i]?' 이 업종은 주 1회로 추가돼요.':'')+'</p><small>'+link(questionURL('ja',i),'출처: GenRank.com · '+genQuestion('ja',i))+' · '+esc(live.ja.list[i].week)+' 측정 주<br>지도에 연결한 체인 중 공동 최다 포함. 역 대표점에서 편도 75m/분으로 계산한 표본이에요. 같은 매장이 여러 역에서 보일 수 있어요. 가격과 취향은 역 수에 반영하지 않아요. © OpenStreetMap contributors</small></div>');
 const sheet=$('modalBody').querySelector('.reachSheet');
 sheet.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.radius){
   exploreReach(i,+b.dataset.radius);
   $('modalBody').querySelector('[data-radius][aria-pressed=true]').focus({preventScroll:true});return;
  }
  if(!b.dataset.chain)return;
  selected=plots[b.dataset.reach].title;locks[i]=b.dataset.chain;
  beforeTry=null;limit=mins;if(!f[i])f[i]=1;
  modal.close();render();$('unlockReach').focus({preventScroll:true});
  document.querySelector('.mapbox').scrollIntoView({block:'start'});
 };
}

/* Compare the union of stations, counting a station only once even when
   two brands tie or share an entrance. No synthetic AI scores. */
function coverageGap(i, area, mins) {
 const d=reachData(i,area,mins);
 if(!d)return null;
 const eligible=new Map(), common=new Set(), alternatives=[];
 for(const row of d.rows){
  if(!knownDrink(i,row.b)||fit(i,row.b).length!==why[i].length)continue;
  for(const pair of row.near){
   if(row.v===d.top.v)common.add(pair.p);
   if(!eligible.has(pair.p)||pair.s.m<eligible.get(pair.p).s.m)eligible.set(pair.p,pair);
  }
 }
 for(const [p,pair] of eligible)if(!common.has(p))alternatives.push(pair);
 alternatives.sort((a,b)=>a.s.m-b.s.m);
 return {total:d.size, common:common.size, matched:eligible.size, alternatives, top:d.top.v, models:d.models};
}
function originLinks(i){
 if(!live)return '측정 자료 없음 · 거리와 메뉴만 비교해요.';
 return '출처: GenRank.com · 측정 주 '+link(questionURL('ja',i),genQuestion('ja',i))+' '+esc(live.ja.list[i].week)+' · '+link(questionURL('ko',i),genQuestion('ko',i))+' '+esc(live.ko.list[i].week)+' · <a href="measurements.html#'+ids[i]+'">집계 보기</a>';
}
// The weekly comparison spans every active category, independently of the open tab.
function weeklyLinks(){
 if(!live||!sum())return '';
 const lines=['ja','ko'].map(lang=>{
  const categories=genTopics[lang],country=lang==='ko'?'한국':'일본';
  const selected=categories.flatMap((label,i)=>f[i]?[i]:[]);
  const byWeek=new Map();
  for(const i of selected){
   const week=live[lang].list[i].week;
   if(!byWeek.has(week))byWeek.set(week,[]);
   byWeek.get(week).push('<a href="'+questionURL(lang,i)+'" aria-label="'+country+' '+categories[i]+' 질문 원문" target="_blank" rel="noopener noreferrer">'+categories[i]+'</a>');
  }
  return [...byWeek].map(([week,links])=>country+' '+esc(week)+'　'+links.join(' · ')).join('<br>');
 });
 return '<small class="weeklySources">출처: GenRank.com · 질문 원문 · 측정 주<br>'+lines.join('<br>')+'</small>';
}
function proofPanel(i,mins){
 const report=coverageGap(i,city,mins);
 if(!report)return '';
 const {total,common,matched,alternatives,top,models}=report;
 const heading=alternatives.length?'조건에 맞는 역이 '+alternatives.length+'곳 더 있어요':matched?'두 방식 모두 '+matched+'개 역에서 조건이 맞아요':'모든 조건에 맞는 역이 없어요';
 const meter=(label,n)=>'<div class="proofMeter"><span>'+label+'</span><meter min="0" max="'+total+'" value="'+n+'"></meter><b>'+n+'곳</b></div>';
 const picks=alternatives.slice(0,3).map(({p,s})=>'<button class="reachPick" data-reach="'+plots.indexOf(p)+'" data-chain="'+esc(s.b)+'"><span>'+esc(p.title)+'역 · '+esc(labels[s.b])+'</span><b>'+s.m+'m ›</b></button>').join('');
 return '<section class="proofPanel"><strong>'+heading+'</strong><p>'+esc(city)+' '+total+'개 역 · 도보 '+mins+'분 · '+(why[i].length?why[i].map(k=>esc(i===0&&k===0?budget+'엔 이내':reasons[i][k])).join(' + '):'추가 취향 조건 없음')+'</p>'+
 meter('최다 언급만',common)+meter('다른 후보 포함',matched)+picks+
 '<small>지도에 연결한 일본 체인 중 AI '+top+'/'+models+'곳이 언급한 최다 체인(공동 포함)과 전체 언급 후보를 비교해요. 같은 역은 한 번만 세고 체인 고정은 적용하지 않아요.</small><small>'+originLinks(i)+'</small></section>';
}
