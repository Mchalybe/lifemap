// Hotel and station routing share the same undirected, centimetre-weighted network.
window.hotelPaths=function hotelPaths(graph,originLL,plot){
 const ll=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
 if(!ll(originLL))throw Error('숙소 위치를 다시 선택해 주세요.');
 if(!Array.isArray(graph?.box)||graph.box.length!==4||!graph.box.every(Number.isFinite)||
    !Array.isArray(graph.points)||!graph.points.length||graph.points.length%2||
    !Array.isArray(graph.edges)||!graph.edges.length||graph.edges.length%3)throw Error('보행 지도 정보가 부족해요.');
 const [south,west,north,east]=graph.box,pts=graph.points;
 if(originLL[0]<south||originLL[0]>north||originLL[1]<west||originLL[1]>east)throw Error('숙소가 이 역의 보행 지도 범위 밖에 있어요.');
 const sx=a=>111320*Math.cos(a*Math.PI/180);
 const meters=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*sx(a[0]));
 const node=i=>[south+pts[i*2]*1e-6,west+pts[i*2+1]*1e-6];
 const valid=i=>Number.isInteger(i)&&i>=0&&i<pts.length/2;
 for(let i=0;i<graph.edges.length;i+=3){
  const e=graph.edges;
  if(!valid(e[i])||!valid(e[i+1])||!Number.isFinite(e[i+2])||e[i+2]<=0)throw Error('보행로 연결 정보를 확인할 수 없어요.');
 }
 const plots=(window.GEO?.plots||[]).filter(p=>p.zone===plot?.zone);
 if(plot&&!plots.includes(plot))plots.push(plot);
 const blocked=new Set(Object.values(window.routeReview||{}).filter(r=>r?.indoor).map(r=>r.ref));
 const meta=new Map(),shops=[],seen=new Set();
 for(const p of plots)for(const t of [...(p.opts||[]),...(window.MEALS?.[p.title]||[])]){
  if(t.floor)blocked.add(t.ref);
  meta.set(t.ref,t);
 }
 function add(i,off,g,b,ref,name,lat,lon){
  if(!valid(i)||!b||!ref||blocked.has(ref)||seen.has(ref)||!ll([lat,lon])||!Number.isFinite(off)||off<0||off>40)return;
  const gap=meters(node(i),[lat,lon]);
  if(!Number.isFinite(gap)||gap>40||Math.abs(off-gap)>2)return;
  shops.push([i,gap,g,b,ref,name||b,lat,lon]);seen.add(ref);
 }
 for(const entry of graph.shops||[])if(Array.isArray(entry))add(...entry);
 // Meal paths start with the shop, followed by its original graph node in
 // station-relative, rounded metres. Never snap to an arbitrary nearby street.
 const grid=new Map();
 for(let i=0;i<pts.length;i+=2){
  const key=Math.floor(pts[i]/20)+','+Math.floor(pts[i+1]/20);
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push(i/2);
 }
 for(const p of plots)for(const t of window.MEALS?.[p.title]||[]){
  if(seen.has(t.ref)||!ll(p.center)||!ll(t.ll)||!Array.isArray(t.path?.[1]))continue;
  const [x,y]=t.path[1],a=p.center[0]-y/111000,c=p.center[1]+x/sx(p.center[0]);
  if(!ll([a,c]))continue;
  const row=Math.floor((a-south)*50000),col=Math.floor((c-west)*50000),match=[];
  for(let u=row-1;u<=row+1;u++)for(let v=col-1;v<=col+1;v++){
   for(const i of grid.get(u+','+v)||[]){
    const n=node(i);
    if(Math.abs((n[0]-a)*111000)<=.57&&Math.abs((n[1]-c)*sx(p.center[0]))<=.57)match.push(i);
   }
  }
  if(match.length===1)add(match[0],t.offset,4,t.b,t.ref,t.name,...t.ll);
 }
 const net=projectWalkStart({...graph,shops},originLL);
 const result=hotelRoute(net,originLL,plot?.title,plot?.zone,{maxDistance:2000,includeLL:true});
 if(result.gap>40)throw Error('숙소에서 보행로까지 40m를 넘어요. 도로와 가까운 다른 숙소를 골라 주세요.');
 const best=new Map();
 for(const t of result.opts){
  const path=t.pathLL,start=meters(originLL,path[1]),end=meters(t.ll,path.at(-2));
  if(start>40||!Number.isFinite(start)||!Number.isFinite(t.m)||t.m>2000||t.m+2<meters(originLL,t.ll)||
     (t.m>180&&t.detour>2.2)||t.m-start-end<1)continue;
  const info=meta.get(t.ref);
  if(!best.has(t.b)||best.get(t.b).m>t.m)
   best.set(t.b,{...t,h:info?.h,kind:info?.kind,startGap:Math.round(start),endGap:Math.round(end)});
 }
 const routes=[...best.values()];
 if(!routes.length)throw Error('숙소에서 2km 안에 연결을 확인한 매장이 없어요. 다른 숙소를 선택해 주세요.');
 return routes.sort((a,b)=>a.m-b.m);
};
