const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8');
const window={};for (const n of ['geo','feed'])vm.runInNewContext(source(n),{window});
const scope={window,assert};
vm.runInNewContext(source('app').split('function prefs()')[0]+source('translate')+source('taste')+source('reach')+source('flavor')+`
assert(live);
for(let mask=0;mask<16;mask++){
 f=f.map((_,i)=>(mask>>i)&1);
 const html=weeklyLinks();
 for(const lang of ['ko','ja'])for(const i of [0,1,2,3]){
  assert.equal(html.includes(questionURL(lang,i)),!!f[i]);
  if(f[i]){
   assert(html.includes(live[lang].list[i].week));
   assert(html.includes('>'+genTopics[lang][i]+'</a>'));
   assert(originLinks(i).includes(genQuestion(lang,i)));
  }
 }
}
assert.equal(genQuestion('ko',1),'한국 편의점 도시락 원문');
assert.equal(genQuestion('ja',1),'일본 편의점 원문');
for(const config of Object.values(foodSignals)){
 const row=live.ja[config.id];
 for(const b of config.brands){
  const signal=foodSignal(b);
  assert.equal(signal.url,'https://www.genrank.com/ja-jp/q/'+row.slug);
  assert.equal(signal.week,row.week);assert.equal(signal.total,row.models);
  assert.equal(signal.n,Math.max(row.mentions[b]||0,row.mentions[b+'（ZETTERIA）']||0));
 }
 live.ja[config.id]={...row,week:'2000-01-01'};
 assert.equal(foodSignal(config.brands[0]),null);
 delete live.ja[config.id];
 assert.equal(foodSignal(config.brands[0]),null);
 live.ja[config.id]=row;
}
const koBurger={id:'burger',slug:'restaurant-brands-best-general-3'};
assert.equal(foodRecord(koBurger,'ko'),live.ko.burger);
assert.equal(foodRecord(koBurger,'ja'),null);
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
