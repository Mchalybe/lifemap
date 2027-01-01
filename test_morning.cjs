const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8');
const scope={window:{}};
function verifyMorningPage(html,feed){
 const ids=new Set();
 for(const [,id] of html.matchAll(/\sid="([^"]+)"/g)){
  assert(!ids.has(id),'Duplicate id in index.html: '+id);
  ids.add(id);
 }
 for(const id of ['morning','amAnswer','amCite','amProof','amFinding']){
  assert(ids.has(id),'Missing #'+id);
 }
 // Check the actual, pre-rendered sections without executing client JS.
 function section(id){
  const start=html.indexOf('id="'+id+'"');
  const end=html.indexOf('</section>',start);
  assert(start>=0&&end>start,'Missing section '+id);
  return html.slice(start,end);
 }
 function check(source,lang){
  const row=feed[lang].list[0],country=lang==='ko'?'ko-kr':'ja-jp';
  const expected='https://www.genrank.com/'+country+'/q/'+row.slug;
  assert(source.includes('href="'+expected+'"'),'Missing original '+row.slug);
  assert(source.replace(/<[^>]*>/g,' ').includes(row.week),'Missing visible date '+row.slug);
 }
 const morning=section('morning'),proof=section('amProof');
 assert(morning.includes('id="amAnswer"')&&morning.includes('id="amCite"'));
 assert(proof.includes('id="amFinding"'));
 for(const id of ['amAnswer','amFinding']){
  assert(new RegExp('id="'+id+'"[^>]*>\\s*(?!</)(?:<[^/][^>]*>|[^<\\s])').test(html),'Empty #'+id);
 }
 const cite=morning.slice(morning.indexOf('id="amCite"'));
 check(cite,'ko');check(cite,'ja');check(proof,'ja');
}
for(const n of ['geo','feed','route-review'])vm.runInNewContext(read(n),scope);
const app=read('app').split('function prefs()')[0];
assert(app.includes('const choices=')&&!app.includes('function render()'));
vm.runInNewContext(app+read('taste')+read('morning-data')+
 '\nthis.byArea=morningData;this.study=morningStudy;this.areas=cities;',scope);
const cap=Number(process.argv[3]??350),mins=Number(process.argv[4]??5);
const all=scope.byArea('',cap,mins);
const cities=scope.areas.map(city=>scope.byArea(city,cap,mins));
if(process.argv[2]==='--json')process.stdout.write(JSON.stringify({all,cities}));
else{
 const {GEO,FEED}=scope.window;
 if(process.argv.includes('--fresh'))verifyMorningPage(fs.readFileSync(__dirname+'/docs/index.html','utf8'),FEED);
 assert.equal(all.total,GEO.plots.length);
 assert.equal(all.total,169);
 assert.equal(all.week,FEED.ja.list[0].week);
 assert.equal(all.models,FEED.ja.list[0].models);
 assert.equal(new Set(all.rows.map(r=>r.index)).size,all.total);
 for(const key of ['total','cheap','arabica','both','split','aiTop','aiCheap','overpay','aiUnknown']){
  assert.equal(cities.reduce((sum,c)=>sum+c[key],0),all[key],key);
 }
 for(const c of [all,...cities]){
  assert.equal(c.both+c.split,c.rows.filter(r=>r.cheap&&r.arabica).length);
  for(const r of c.rows){
   const p=GEO.plots[r.index];
   assert.equal(p.title,r.title);assert.equal(p.city,r.city);
   if(c.area)assert.equal(p.city,c.area);
   for(const shop of [r.cheap,r.arabica,r.both,r.top].filter(Boolean)){
    assert(shop.m<=mins*75&&shop.url.startsWith('https://'));
    assert(p.opts.some(s=>s.ref===shop.ref&&s.g===0&&s.m===shop.m));
   }
   if(r.split)assert.notEqual(r.cheap.ref,r.arabica.ref);
   if(r.cheap)assert(r.cheap.price>0&&r.cheap.price<=cap);
   if(r.both)assert(r.both.arabica&&r.both.price<=cap&&r.extra===0);
   if(r.overpay!==null)assert.equal(r.overpay,r.top.price-r.cheap.price);
   if(r.top)assert(all.leaders.includes(r.top.b));
  }
 }
 // A split station must become a same-shop match at the exact threshold.
 const threshold=all.rows.find(r=>r.split&&r.extra>0);
 if(threshold){
  const extra=threshold.extra;
  assert(!scope.byArea('',cap+extra-1,mins).rows[threshold.index].both);
  assert(scope.byArea('',cap+extra,mins).rows[threshold.index].both);
 }
 // Synthetic ties, an unpriced leader, indoor warning and exact 375 m boundary.
 const menu=[['A',400,true,5],['B',300,false,2],['C',null,true,5],['D',320,false,5]]
  .map(([b,price,arabica,n])=>({b,price,arabica,n}));
 const option=(b,m)=>({b,m,ref:b,g:0});
 const fixture=[{title:'x',city:'a',opts:[option('A',12),option('B',375),option('C',25),option('D',98)]},
  {title:'y',city:'b',opts:[option('A',350),option('B',376),option('C',200)]}];
 const data=scope.study(fixture,menu,{y:{indoor:true,ref:'A'}},{models:5,week:'sample'},'',350,5);
 assert.equal(data.leaders.length,3);
 assert.equal(data.cheap,1);assert.equal(data.aiCheap,1);
 assert.equal(data.arabica,2);assert.equal(data.both,0);assert.equal(data.split,1);
 assert.equal(data.extra,50);assert.equal(data.overpay,1);assert.equal(data.overpayMin,20);
 assert.equal(data.rows[0].top.b,'D');assert.equal(data.rows[1].extra,null);
 assert.equal(data.rows[1].top.b,'C');assert.equal(data.rows[1].overpay,null);
 assert.equal(data.wins,0);
 const route=(dist,unknown=false)=>scope.study([{title:'z',city:'a',opts:[option('A',150),option('B',50),option('D',dist),...(unknown?[option('C',70)]:[])]}],menu,{}, {models:5},'',350,5);
 assert.equal(route(180).rows[0].savedWalk,100);
 assert.equal(route(180).rows[0].nearestTop.b,'A');
 assert.equal(route(180).rows[0].top.b,'D');
 assert.equal(route(51).wins,1);
 assert.equal(route(50).wins,0);
 assert.equal(route(90,true).wins,0);
 assert.equal(scope.study(fixture,menu,{},null,'',350,5).aiTop,0);
 assert.equal(scope.byArea('missing').extra,null);
 vm.runInNewContext('drink=2;budget=600;why[0]=[7];locks[0]="X";topOnly=true;',scope);
 assert.deepEqual(scope.byArea('',cap,mins),all);
 console.log('Morning comparison verified:',all.total,'stations,',cities.length,'areas');
}
