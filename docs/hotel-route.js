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
 if(!pts.every(Number.isFinite))throw Error('보행로 좌표를 확인할 수 없어요.');
 for(let i=0;i<graph.edges.length;i+=3){
  const e=graph.edges;
  if(!valid(e[i])||!valid(e[i+1])||!Number.isFinite(e[i+2])||e[i+2]<=0)throw Error('보행로 연결 정보를 확인할 수 없어요.');
  // Rounding to microdegrees can move an endpoint by about 7 cm in Japan.
  const chord=meters(node(e[i]),node(e[i+1]));
  if(chord-e[i+2]/100>Math.max(.3,chord*.01))throw Error('보행로 거리 정보가 좌표와 일치하지 않아요.');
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
 // A projected point belongs to one original edge only. At a crossing, an
 // equally near edge without a shared node may be on another level.
 const split=result.start===pts.length/2;
 const anchors=split?[net.edges.at(-6),net.edges.at(-2)]:[result.start];
 const startNode=[south+net.points[2*result.start]*1e-6,west+net.points[2*result.start+1]*1e-6];
 const startGap=meters(originLL,startNode);
 if(startGap>40)throw Error('숙소와 보행로 연결이 40m를 넘어요. 입구를 다시 지정해 주세요.');
 let caution=false;
 const scale=sx(originLL[0]),e=graph.edges;
 const adjacent=new Set();
 if(!split)for(let i=0;i<e.length;i+=3){
  if(e[i]===result.start)adjacent.add(e[i+1]);
  if(e[i+1]===result.start)adjacent.add(e[i]);
 }
 for(let i=0;i<e.length;i+=3){
  const a=e[i],b=e[i+1];
  if(anchors.includes(a)||anchors.includes(b))continue;
  const x=(west-originLL[1]+pts[a*2+1]*1e-6)*scale,y=(south-originLL[0]+pts[a*2]*1e-6)*111000;
  const dx=(pts[b*2+1]-pts[a*2+1])*scale*1e-6,dy=(pts[b*2]-pts[a*2])*.111;
  if(Math.abs(x)>Math.abs(dx)+startGap+2||Math.abs(y)>Math.abs(dy)+startGap+2)continue;
  const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
  // When the other foot is exactly the next node on the same walk, both
  // choices already share a verified connection rather than a crossing.
  if((t===0&&adjacent.has(a))||(t===1&&adjacent.has(b)))continue;
  const difference=Math.hypot(x+t*dx,y+t*dy)-startGap;
  if(Math.abs(difference)<=.2)throw Error('숙소 근처 보행로가 겹쳐요. 실제 입구가 있는 길을 지도에서 다시 지정해 주세요.');
  if(difference<2)caution=true;
 }
 const best=new Map();
 for(const t of result.opts){
  const path=t.pathLL,start=meters(originLL,path[1]),end=meters(t.ll,path.at(-2));
  const connectors=start+end;
  if(start>40||!Number.isFinite(start)||!Number.isFinite(t.m)||t.m>2000||t.m+2<meters(originLL,t.ll)||
     (t.m>180&&t.detour>2.2)||t.roadMeters<1||(connectors>10&&connectors>t.roadMeters))continue;
  const walkNote=caution?'숙소 근처에 가까운 보행로가 여럿이에요. 입구가 있는 쪽을 확인하세요.':
   connectors>30||connectors>t.m/3?'입구까지 추정한 구간이 길어요. 실제 출입구를 확인하세요.':'';
  const info=meta.get(t.ref);
  if(!best.has(t.b)||best.get(t.b).m>t.m)
   best.set(t.b,{...t,h:info?.h,kind:info?.kind,startGap:Math.round(start),endGap:Math.round(end),walkNote});
 }
 const routes=[...best.values()];
 if(!routes.length)throw Error('숙소에서 2km 안에 연결을 확인한 매장이 없어요. 다른 숙소를 선택해 주세요.');
 return routes.sort((a,b)=>a.m-b.m);
};
