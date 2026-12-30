const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8');
const window={};for (const n of ['geo','feed'])vm.runInNewContext(source(n),{window});
const scope={window,assert};
vm.runInNewContext(source('app').split('function prefs()')[0]+source('translate')+source('taste')+source('reach')+`
assert(live);
for(const i of [0,1,2,3]){
 assert.equal(live.ja.list[i].slug,ids[i]);assert.equal(live.ko.list[i].slug,kq[i]);
 assert(choices[i].length>0);assert(originLinks(i).includes(questionURL('ja',i)));assert(originLinks(i).includes(questionURL('ko',i)));
 for(const area of cities)for(const m of [3,5,8,15]){
  const d=coverageGap(i,area,m);
  assert(d.matched<=d.total&&d.common<=d.matched);
  assert.equal(d.matched-d.common,d.alternatives.length);
  assert.equal(new Set(d.alternatives.map(a=>a.p)).size,d.alternatives.length);
  for(const {p,s} of d.alternatives){
   assert(s.m<=75*m);assert.equal(fit(i,s.b).length,why[i].length);assert.equal(p.city,area)
  }
 }
 assert(proofPanel(i,5).includes('GenRank.com'));
}
for(const a of choices)for(const c of a)c.v=1;
for(let i=0;i<4;i++)assert.equal(coverageGap(i,city,5).alternatives.length,0);
`,scope);
console.log('Coverage, source links and tied counts verified');
