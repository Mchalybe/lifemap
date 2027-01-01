/* Project a chosen street point only onto a near-straight walking edge.
   Keep the original edge weight, split at the projection and never connect
   two crossing ways. A temporary point never modifies the cached graph. */
function projectWalkStart(graph,ll){
 const [lat,lon]=ll,[south,west]=graph.box;
 const sx=111320*Math.cos(lat*Math.PI/180),sy=111000;
 const pts=graph.points,edges=graph.edges,n=pts.length/2;
 let best=28.01,edge=-1,ratio=0,nearest=Infinity;
 const xs=new Float64Array(n),ys=new Float64Array(n);
 for(let i=0;i<n;i++){
  xs[i]=(west-lon+pts[i*2+1]*1e-6)*sx;
  ys[i]=(south-lat+pts[i*2]*1e-6)*sy;
  nearest=Math.min(nearest,Math.hypot(xs[i],ys[i]));
 }
 if(nearest<=1.5)return graph;
 for(let k=0;k<edges.length;k+=3){
  const u=edges[k],v=edges[k+1],x=xs[u],y=ys[u],dx=xs[v]-x,dy=ys[v]-y;
  const len=Math.hypot(dx,dy);
  if(len<3||Math.abs(len-edges[k+2]/100)>Math.max(.9,len*.02))continue;
  const t=-(x*dx+y*dy)/(len*len);
  if(t<=0||t>=1)continue;
  const gap=Math.hypot(x+t*dx,y+t*dy);
  if(gap<best){best=gap;edge=k;ratio=t}
 }
 if(edge<0||best+1.5>=nearest)return graph;
 const [a,b,w]=edges.slice(edge,edge+3),first=Math.round(w*ratio);
 if(first<1||first>=w)return graph;
 const coord=i=>pts[a*2+i]+ratio*(pts[b*2+i]-pts[a*2+i]);
 return {...graph,points:pts.concat(coord(0),coord(1)),edges:edges.concat(a,n,first,n,b,w-first)};
}
function walkBreakdown(p,s,d){
 const distance=d?.m??s.m;
 const from=Math.max(0,Math.round(d?.offset??p.gap??0));
 const to=Math.max(0,Math.round(s.offset||0));
 const gap=Math.min(from+to,distance);
 const road=distance-gap;
 return {distance,from,to,gap,road,check:gap>30||gap>distance*.33||s.floor||reviewed(p,s)?.indoor};
}
function walkDescription(p,s,d){
 const v=walkBreakdown(p,s,d);
 return '보행로 약 '+v.road+'m · 점선 연결 약 '+v.gap+'m'+(v.check?' · 출입구 확인 필요':'');
}
function sameStartOptions(p,i,d,net){
 const picked=p.opts.filter(s=>s.g===i&&s.offset<=40&&choices[i].some(c=>c.b===s.b));
 const candidates=new Map(picked.map(s=>[s.ref,s]));
 const shops=net.shops.filter(row=>candidates.has(row[4])&&row[1]<=40&&candidates.get(row[4]).b===row[3]);
 if(!shops.length)return [];
 const g=projectWalkStart({...net,shops},d.ll);
 const result=hotelRoute(g,d.ll,p.title,p.zone);
 if(result.gap>28)return [];
 const [lat,lon]=p.center,scale=a=>111320*Math.cos(a*Math.PI/180);
 return result.opts.map(r=>{
  const s=candidates.get(r.ref),path=r.path.map(([x,y])=>[(d.ll[1]-lon)*scale(lat)+x*scale(lat)/scale(d.ll[0]),(lat-d.ll[0])*111000+y]);
  const door={...d,m:r.m,detour:r.detour,offset:result.gap,path,temporary:true};
  return {s,door,hits:evaluate(i,s).hits,signal:numbers(i,s.b)};
 }).filter(x=>x.door.m>0&&!(x.door.m>180&&x.door.detour>2.2)).sort((a,b)=>a.door.m-b.door.m||b.hits-a.hits);
}
function gateChoices(p) {
 const unique=new Map();
 for(const gate of [...(p.exits||[]),...(window.STATION_GATES?.[p.title]||[])]){
  if(gate.ll&&gate.ref&&!unique.has(gate.ref))unique.set(gate.ref,gate);
 }
 return Array.from(unique.values());
}
const walkOrderByDoor=new WeakMap();
function rankWalks(rows,order){
 // Distance breaks ties. Keep the original nearest-first list intact.
 const score=r=>order==='taste'?r.hits:order==='ai'?r.signal.n:0;
 return [...rows].sort((a,b)=>score(b)-score(a)||a.door.m-b.door.m||b.hits-a.hits);
}
function walkInsight(rows,order,i){
 const near=rows[0],ranked=rankWalks(rows,order),first=ranked[0];
 const taste=why[i].length;
 const brand=r=>labels[r.s.b];
 const extra=r=>r.door.m===near.door.m?'같은 거리':(r.door.m-near.door.m)+'m 더';
 const agrees=(r)=>fit(i,r.s.b).map(k=>!i&&!k?budget+'엔 이내':reasons[i][k]);
 const tie=ranked[1]?.signal.n===first.signal.n;
 if(order==='ai'){
  const n=first.signal.n;
  return brand(first)+' · '+(tie?'공동 ':'')+'최다 언급 '+n+'/'+live.ja.list[i].models+'곳'+
    (first===near?' · 최단 거리': ' · '+extra(first));
 }
 if(order==='taste'){
  if(!first.hits)return '선택한 취향이 확인된 곳이 없어 가까운 순으로 정렬했어요.';
  return brand(first)+' · '+(first===near?'최단 거리':extra(first))+'\n'+agrees(first).join(', ')+' 일치';
 }
 const better=taste&&rows.find(r=>r.hits>near.hits&&r.door.m<=limit*75);
 if(better){
  const betterAt=agrees(better).filter(t=>!agrees(near).includes(t));
  return brand(better)+' · '+extra(better)+'\n'+betterAt[0]+' 조건이 맞아요.';
 }
 return brand(near)+'까지 약 '+near.door.m+'m'+(near.door.m>limit*75?' · 모든 후보가 희망 시간을 넘어요.':
  taste&&near.hits===taste&&knownDrink(i,near.s.b)?' · 내 취향이 모두 맞아요.':' · 약 '+Math.ceil(near.door.m/75)+'분');
}
async function compareDeparture(p,i,d,order=walkOrderByDoor.get(d)||'near'){
 const prompt='같은 출발점에서 비교';
 const gates=gateChoices(p);
 function picker(){
  const box=$('walkChoices');
  if(!gates.length||!box)return;
  const label=document.createElement('label');label.className='chooseOrigin';
  label.innerHTML='출구 후보 <select id="walkFrom">'+(!d||d.manual?'<option value="">'+(d?'직접 지정':'표지판에 적힌 출구를 선택하세요')+'</option>':'')+
   gates.map((gate,n)=>'<option value="'+n+'" '+(gate.ref===d?.ref?'selected':'')+'>'+esc(gateLabel(gate))+
   (gates.filter(other=>other.code===gate.code).length>1?' · '+Math.round(Math.hypot((gate.ll[0]-p.center[0])*111000,(gate.ll[1]-p.center[1])*111320*Math.cos(p.center[0]*Math.PI/180)))+'m 지점':'')+'</option>').join('')+'</select>';
  box.prepend(label);
  $('walkFrom').onchange=e=>{if(e.target.value!=='')compareDeparture(p,i,gates[+e.target.value],order)};
 }
 if(!d){show(prompt,'<div id="walkChoices"><p>실제 출구를 고르면 그곳에서 각 매장까지 다시 계산해요. 역 내부 이동은 제외해요.</p></div>');picker();return}
 show(prompt,'<p id="waitWalk" role="status">보행로를 따라 거리를 다시 계산하고 있어요…</p>');
 const wait=$('waitWalk');
 try{
  const net=await walkGraph(p.zone);
  if(!wait.isConnected||!modal.open)return;
  const rows=sameStartOptions(p,i,d,net);
  if(!rows.length){show(prompt,'<div id="walkChoices"><p>연결을 확인할 수 있는 매장이 없어요. 다른 출구나 지도의 보행로를 선택해 주세요.</p></div>');picker();return}
  const asks=why[i].length,record=live?.ja.list[i];
  const modes=[['near','거리순'],...(asks?[['taste','취향순']]:[]),...(record?[['ai','AI 언급순']]:[])];
  if(!modes.some(([key])=>key===order))order='near';
  show(prompt,'<div id="walkChoices"><p class="walkLocation">'+esc(p.title)+'역 · '+esc(gateLabel(d))+' 기준 · 예상 거리</p>'+
   (modes.length>1?'<div class="walkSort" role="group" aria-label="매장 정렬">'+modes.map(([key,label])=>btn('walksort',key,label,key===order)).join('')+'</div>':'')+
   '<strong id="walkInsight" role="status"></strong>'+
   (record?'<small class="walkSource">'+link(questionURL('ja',i),'출처: GenRank.com · '+genQuestion('ja',i))+' <span>측정 주 '+esc(record.week)+'</span></small>':'<small>AI 집계가 없어 거리와 확인된 취향으로만 비교해요.</small>')+
   '<div id="walkRanks"></div><details><summary>거리와 언급 수는 어떻게 계산하나요?</summary>'+
   '<p>역 주변 조사 지점 중 체인별 한 곳을 비교해요. 분당 75m로 예상하며 역 내부 이동은 제외해요. 점선은 도로와 출입구 사이의 추정 구간이에요. 1.4km를 넘거나 연결이 어렵거나 우회가 큰 길은 제외해요.</p>'+
   (record?'<p>일본 질문에 정상 응답한 AI '+record.models+'곳 중 체인을 언급한 수예요. 다른 표기는 가장 많이 나온 하나만 세요. 동률이면 가까운 곳이 먼저예요.</p>':'')+
   '<p>취향은 확인된 항목만 세요. 지점별 메뉴와 재고는 다를 수 있어요.</p></details></div>');
  picker();
  const ranked=$('walkRanks');
  function render(){
   $('walkChoices').querySelectorAll('[data-walksort]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.walksort===order)));
   $('walkInsight').textContent=walkInsight(rows,order,i);
   ranked.innerHTML=rankWalks(rows,order).map(r=>{
    const {s,door,hits,signal}=r,extra=door.m-rows[0].door.m;
    const facts=[asks?'취향 '+hits+'/'+asks:'',record?'AI 언급 '+signal.n+'/'+record.models:'',!knownDrink(i,s.b)?'음료 미확인':''].filter(Boolean);
    return '<button data-walkchoice="'+rows.indexOf(r)+'"><b>'+esc(labels[s.b])+'</b><b>약 '+door.m+'m · '+Math.ceil(door.m/75)+'분</b>'+
     '<span><em>'+(extra?'+'+extra+'m':'최단 거리')+'</em>'+facts.join(' · ')+'</span>'+
     (door.m>limit*75?'<small class="walkOver">희망 시간 '+limit+'분 초과</small>':'')+
     '<small>'+walkDescription(p,s,door)+'</small></button>';
   }).join('');
  }
  render();
  $('walkChoices').onclick=e=>{
   const sort=e.target.closest('[data-walksort]');
   if(sort){order=sort.dataset.walksort;render();return}
   const b=e.target.closest('[data-walkchoice]');if(!b)return;
   const {s,door}=rows[+b.dataset.walkchoice];
   walkOrderByDoor.set(door,order);
   modal.close();
   atlas.meal(p,s,labels[s.b],()=>compareDeparture(p,i,door),true,'same',true,door);
  };
 }catch(e){
  if(!wait.isConnected||!modal.open)return;
  show(prompt,'<div id="walkChoices"><p role="status">보행 자료를 읽지 못했어요. 연결 상태를 확인해 주세요.</p><button id="walkRetry">다시 계산하기</button></div>');
  picker();$('walkRetry').onclick=()=>compareDeparture(p,i,d,order);
 }
}
