const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8')
const window={},scope={window,assert,console}
for(const n of ['geo','meals','meal-exits','gates','feed'])vm.runInNewContext(read(n),scope)
vm.runInNewContext(read('app').split('function prefs()')[0]+read('translate')+read('taste')+read('lodging').split('async function setStay')[0]+read('walking')+`
const g={box:[0,0,1,1],points:[200,0,200,1000],edges:[0,1,11132],shops:[[1,0,0,'cafe','id','cafe',.0002,.001]]};
const start=[.00021,.0005];
const projected=projectWalkStart(g,start);
assert.equal(projected.points.length,6);
assert.equal(g.points.length,4);
assert.equal(projected.edges[5]+projected.edges[8],11132);
assert.equal(hotelRoute(projected,start,'sample','sample').opts[0].m,57);
assert.equal(projectWalkStart(g,[.0002,0]),g);
let paths=0,exits=0,far=0;
for(const p of plots){
 for(const s of [...p.opts,...window.MEALS[p.title]||[]]){
  const door=s.door||window.MEAL_EXITS?.[p.title]?.[s.ref];
  for(const row of [s,door].filter(Boolean)){
   const path=row.path;assert(path.length>=3);
   const xy=ll=>[(ll[1]-p.center[1])*111320*Math.cos(p.center[0]*Math.PI/180),(p.center[0]-ll[0])*111000];
   const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   assert(dist(path[0],xy(s.ll))<3,p.title);
   assert(dist(path.at(-1),xy(row===s?p.center:row.ll))<3,p.title);
   const length=path.slice(1).reduce((sum,x,k)=>sum+dist(x,path[k]),0);
   assert(Math.abs(row.m-length)<=Math.max(10,row.m*.08),p.title);
   if(row===s)paths++;else exits++;
   if((row===s?p.gap:row.offset)+s.offset>30)far++;
  }
 }
}
console.log(plots.length,paths,exits,far);
this.compare=(p,s,g)=>sameStartOptions(p,s.g,s.door,g);
`,scope)
let tests=0,total=0;
for(const zone of new Set(window.GEO.plots.map(p=>p.zone))){
 let graph;window.loadWalkGraph=(name,g)=>{assert.equal(name,zone);graph=g}
 vm.runInNewContext(read('net/'+zone),scope)
 for(const p of window.GEO.plots.filter(p=>p.zone===zone)){
  const s=p.opts.find(x=>x.door)||p.opts[0];
  if(!s)continue;
  const gate=s.door||window.STATION_GATES[p.title]?.[0];
  if(!gate)continue;
  const example={...s,door:gate};
  const rows=scope.compare(p,example,graph)
  tests++;total+=rows.length;
  for(const {s:q,door:d} of rows){
   assert.equal(gate.ll,d.ll);assert(q.g===s.g&&d.m>0&&d.m<=1400);
   assert(Math.abs(d.path.at(-1)[1]-(p.center[0]-d.ll[0])*111000)<1)
  }
 }
}
console.log('same origin tested',tests,total)
