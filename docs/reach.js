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
 show(city+' · '+names[i]+' 찾기','<div class="reachSheet"><div class="reachTimes">'+[3,5,8,10,15].map(m=>btn('radius',m,m+'분',mins===m)).join('')+'</div><p class="reachLead">'+line+'</p><div class="reachLegend"><b>체인 선택</b><b>AI 언급</b><b>도보 가능 역</b></div>'+body+
 '<p>역을 누르면 '+mins+'분 기준과 해당 체인이 적용돼요.'+(!f[i]?' 이 업종은 주 1회로 추가돼요.':'')+'</p><small>'+link(questionURL('ja',i),'출처: GenRank.com')+' · '+esc(live.ja.list[i].week)+' 측정 주<br>지도에 연결한 체인 중 공동 최다 포함. 역 대표점에서 편도 75m/분으로 계산한 표본이에요. 같은 매장이 여러 역에서 보일 수 있어요. 가격과 취향은 역 수에 반영하지 않아요. © OpenStreetMap contributors</small></div>');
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
