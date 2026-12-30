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
async function compareDeparture(p,i,d){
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
  $('walkFrom').onchange=e=>{if(e.target.value!=='')compareDeparture(p,i,gates[+e.target.value])};
 }
 if(!d){show(prompt,'<div id="walkChoices"><p>실제 출구를 고르면 그곳에서 각 매장까지 다시 계산해요. 역 내부 이동은 제외해요.</p></div>');picker();return}
 show(prompt,'<p id="waitWalk" role="status">보행로를 따라 거리를 다시 계산하고 있어요…</p>');
 const wait=$('waitWalk');
 try{
  const net=await walkGraph(p.zone);
  if(!wait.isConnected||!modal.open)return;
  const rows=sameStartOptions(p,i,d,net);
  if(!rows.length){show(prompt,'<div id="walkChoices"><p>연결을 확인할 수 있는 매장이 없어요. 다른 출구나 지도의 보행로를 선택해 주세요.</p></div>');picker();return}
  const within=rows.filter(r=>r.door.m<=limit*75);
  const fitRows=within.filter(r=>r.hits===why[i].length&&knownDrink(i,r.s.b));
  const best=fitRows[0];
  const better=within.find(r=>r.hits>rows[0].hits);
  const trade=better?(better.door.m===rows[0].door.m?'같은 거리의 ': (better.door.m-rows[0].door.m)+'m 더 걸어 ')+labels[better.s.b]+'에 가면 취향이 '+(better.hits-rows[0].hits)+'개 더 맞아요.':'';
  const msg=best&&best!==rows[0]?'가장 가까운 곳에서 '+(best.door.m-rows[0].door.m)+'m 더 걸으면 '+labels[best.s.b]+'에서 조건을 모두 충족해요.':
    best?'가장 가까운 '+labels[best.s.b]+'에서 조건을 모두 충족해요.':trade|| (within.length?'도보 한도 안에 모든 조건이 맞는 곳은 없어요.':'모든 후보가 도보 한도를 넘어요.');
  show(prompt,'<div id="walkChoices"><p>'+esc(p.title)+'역 · '+esc(gateLabel(d))+' 기준 · 예상 거리</p><strong>'+esc(why[i].length?msg:'가까운 순으로 비교했어요.')+'</strong>'+
  (live?'<small>'+link(questionURL('ja',i),'출처: GenRank.com 일본')+' · 측정 주 '+esc(live.ja.list[i].week)+'</small>':'')+
  rows.map(({s,door,hits,signal},k)=>'<button data-walkchoice="'+k+'"><b>'+esc(labels[s.b])+'</b><b>'+door.m+'m · 약 '+Math.ceil(door.m/75)+'분</b><span>'+
  (door.m>limit*75?'희망 거리 초과 · ':'')+(why[i].length?'조건 '+hits+'/'+why[i].length+' · ':'')+(live?'AI 언급 '+signal.n+'/'+live.ja.list[i].models:'')+'</span><small>'+walkDescription(p,s,door)+'</small></button>').join('')+
  '<small>역 대표점 주변에서 조사한 매장을 같은 출발점으로 비교해요. 1.4km 초과, 연결이 불명확하거나 우회가 큰 경로는 제외합니다. 역 내부 이동은 포함하지 않아요.</small></div>');
  picker();
  $('walkChoices').onclick=e=>{
   const b=e.target.closest('[data-walkchoice]');if(!b)return;
   const {s,door}=rows[+b.dataset.walkchoice];
   modal.close();
   atlas.meal(p,s,labels[s.b],()=>compareDeparture(p,i,door),true,'same',true,door);
  };
 }catch(e){if(wait.isConnected)wait.textContent='보행 자료를 읽지 못했어요. 연결 상태를 확인하거나 길찾기를 이용하세요.'}
}
