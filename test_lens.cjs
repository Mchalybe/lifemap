const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};
for(const name of ['habit-lens','geo'])vm.runInNewContext(fs.readFileSync(__dirname+'/docs/'+name+'.js','utf8'),context);
const compare=context.lensCompare,plots=context.window.GEO.plots;
const shops=[{b:'a',v:5},{b:'b',v:5},{b:'c',v:3}];
const station=(...rows)=>({opts:rows.map(([b,m,both])=>({b,m,both}))});
// A tied leader can meet the single condition even if it misses another.
const relaxed=compare([station(['c',61,true],['b',74])],shops,1,s=>s.both,()=>true);
assert.equal(relaxed.all[0].missed,false);
const results=compare([station(['c',75,true],['a',76,true]),station(['c',74],['b',75]),station(['a',76],['d',1])],shops,1,s=>s.both,()=>true);
assert.equal(results.all.length,1);
assert.equal(results.all[0].missed,true);
assert.equal(results.extra.length,1);
assert.equal(results.extra[0].missed,false);
assert.equal(results.unmatched.length,1);
assert.equal(results.extra[0].s.b,'c');
for(let i=0;i<4;i++){
 const chains=[...new Set(plots.flatMap(p=>p.opts.filter(s=>s.g===i).map(s=>s.b)))].map((b,k)=>({b,v:k+1}));
 for(const mins of [3,5,8,10,15]){
  const accept=s=>s.g===i&&s.b===chains[0].b;
  const match=s=>s.g===i;
  const {all,extra,unmatched}=compare(plots,chains,mins,accept,match);
  assert.equal(new Set([...all,...extra].map(x=>x.p).concat([...unmatched])).size,plots.length);
  assert.equal(all.length+extra.length+unmatched.length,plots.length);
  for(const {p,s} of [...all,...extra]){
   const near=p.opts.filter(x=>match(x)&&x.m<=mins*75);
   const exact=near.filter(accept);
   assert.equal(s.m,Math.min(...(exact.length?exact:near).map(x=>x.m)));
  }
 }
}
console.log('Priority coverage, tied leaders, distance limits and station deduplication verified');
