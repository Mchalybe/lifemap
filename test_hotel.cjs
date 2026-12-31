const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window={};
const load=f=>vm.runInThisContext(fs.readFileSync(__dirname+'/docs/'+f+'.js','utf8'),{filename:f+'.js'});
for(const f of ['lodging','walking','hotel-route'])load(f);
const w=window,paths=w.hotelPaths;
const plot={zone:'a',title:'test',center:[35,139],opts:[]};
const net={box:[35,139,35.03,139.03],points:[0,0,1000,0,16000,0,22000,0,0,500,1000,500],
 edges:[0,1,11100,1,2,166500,2,3,66600,4,5,11100],
 shops:[[1,0,0,'coffee','node/1','A',35.001,139],[2,0,0,'coffee','node/2','B',35.016,139],
 [2,0,0,'distant','node/3','C',35.016,139],[3,0,1,'over','node/4','D',35.022,139],
 [5,0,0,'unreachable','node/5','E',35.001,139.0005],[1,55,1,'bad','node/6','F',35.001,139.0006]]};
const source=JSON.stringify(net),origin=[35.0005,139.0001];
w.MEALS={test:[{ref:'node/7',ll:[35.001,139.0001],path:[[9,-111],[0,-111]],b:'food',offset:9}]};
let result=paths(net,origin,plot);
assert.equal(result.length,3);
assert.equal(result[0].b,'coffee');
assert.equal(result[0].startGap,9);
assert.equal(result[0].roadMeters,56);
assert.equal(result[0].walkNote,'');
assert.equal(result[0].m,65);
assert.equal(result[1].b,'food');
assert.equal(result[1].endGap,9);
assert.equal(result[2].b,'distant');
assert.equal(result[2].m,1730);
assert.equal(JSON.stringify(net),source);
assert.equal(paths({...net,shops:[]},origin,plot)[0].b,'food');
const detour={...net,points:[0,0,1000,0,3000,0],edges:[0,1,25100,0,2,33300],
 shops:[net.shops[0],[2,0,0,'coffee','node/8','H',35.003,139]]};
assert.equal(paths(detour,plot.center,plot)[0].ref,'node/8','keep second branch when the closest has an extreme detour');
// Same coordinates at an overpass do not prove a connection between ways.
const crossing={...net,points:[0,1000,2000,1000,1000,0,1000,2000],edges:[0,1,22200,2,3,18238],
 shops:[[1,0,0,'coffee','node/8','A',35.002,139.001],[3,0,1,'shop','node/9','B',35.001,139.002]]};
assert.throws(()=>paths(crossing,[35.001,139.001],plot),/겹쳐/);
const caution=paths(crossing,[35.00101,139.001],plot);
assert.equal(caution.length,1,'never join disconnected ways');
assert.match(caution[0].walkNote,/여럿/);
assert.throws(()=>paths({...crossing,edges:[0,1,50]},[35.001,139.001],plot),/거리 정보/);
assert.throws(()=>paths({...crossing,points:[0,0,NaN,0]},origin,plot),/좌표/);
const short={...net,points:[0,0,100,0],edges:[0,1,1110],shops:[[1,20,0,'coffee','node/8','A',35.0001,139.00022]]};
assert.throws(()=>paths(short,plot.center,{...plot,title:'none'}),/연결/,'most of this trip is an unverified connector');
assert.throws(()=>paths({...net,points:net.points.slice(0,8),edges:net.edges.slice(0,9)},[35.0005,139.00045],plot),/40m/);
w.routeReview={test:{indoor:true,ref:'node/7'}};
assert.throws(()=>paths({...net,shops:[]},origin,plot));
for(const ll of [null,[35],[NaN,139],[36,140],[35.02,139.02]])assert.throws(()=>paths(net,ll,plot));
for(const f of ['geo','meals','stays','route-review'])load(f);
const graphs=new Map();
w.loadWalkGraph=(zone,net)=>graphs.set(zone,net);
let ok=0,meal=0,options=0,both=0,cautions=0;
const hasBoth=rows=>rows.some(r=>r.g===0)&&rows.some(r=>r.g===4);
const failed=[],noAlternative=[];
for(const p of w.GEO.plots){
 if(!graphs.has(p.zone))load('net/'+p.zone);
 const scale=111320*Math.cos(p.center[0]*Math.PI/180);
 const dist=h=>Math.hypot((h[4]-p.center[0])*111000,(h[5]-p.center[1])*scale);
 const nearest=w.STAYS.map(h=>[h,dist(h)]).filter(x=>x[1]<=2000).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
 if(!nearest.length){failed.push([p.title,'no hotels nearby']);noAlternative.push(p.title);continue}
 const hotel=nearest[0];
 const ll=hotel.slice(4,6);
 let rows;
 try{rows=paths(graphs.get(p.zone),ll,p)}
 catch(e){
  if(!/보행|연결/.test(e.message))throw e;
  const alternative=nearest.slice(1).findIndex(h=>{
   try{const routes=paths(graphs.get(p.zone),h.slice(4,6),p);if(hasBoth(routes))both++;return routes.length>0}
   catch(other){if(!/보행|연결/.test(other.message))throw other;return false}
  });
  failed.push([p.title,e.message,alternative<0?null:alternative+2,alternative<0?null:nearest[alternative+1][0]]);
  if(alternative<0)noAlternative.push(p.title);
  continue;
 }
 assert.equal(new Set(rows.map(r=>r.b)).size,rows.length);
 for(const row of rows){
  assert.ok(row.m>0&&row.m<=2000&&row.startGap<=40&&row.endGap<=40&&row.pathLL.length>=4);
  assert.ok(Math.abs(row.m-row.startGap-row.endGap-row.roadMeters)<=1);
  if(row.walkNote)cautions++;
  assert.equal(String(row.pathLL[0]),String(ll));
  assert.equal(String(row.pathLL.at(-1)),String(row.ll));
 }
 options+=rows.length;
 if(rows.some(r=>r.g===4))meal++;
 if(hasBoth(rows))both++;
 ok++;
}
console.log({stations:w.GEO.plots.length,hotels:w.STAYS.length,ok,meal,both,options,cautions,failed,noAlternative});
assert.ok(ok>w.GEO.plots.length*.65&&meal>ok*.4);
assert.deepEqual(noAlternative,[],'at least one routable lodging within 2 km of each station');
assert.ok(both>w.GEO.plots.length*.9,'a cafe and restaurant should be reachable at most stations');
