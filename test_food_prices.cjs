// Offline regression checks for product identity, region restrictions and real route coverage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{}};
for(const file of ['food-prices','geo','meals','route-review','stay-budget']){
 vm.runInNewContext(fs.readFileSync(__dirname+'/docs/'+file+'.js','utf8'),context);
}
const {foodPrices,priceApplies,GEO,MEALS,routeReview}=context.window;
const ids=new Set(),used=new Set(),counts={};
const officialHosts=new Set([
 'menu.starbucks.co.jp','www.komeda.co.jp','www.tullys.co.jp','www.doutor.co.jp',
 'www.sej.co.jp','www.lawson.co.jp','www.family.co.jp','www.ministop.co.jp',
 'www.sukiya.jp','www.matsuyafoods.co.jp','www.yoshinoya.com','www.nakau.co.jp',
 'www.arclandservice.co.jp','www.yayoiken.com','jp.marugame.com','www.hanamaruudon.com',
 'www.ohsho.co.jp','hidakaya.hiday.co.jp','www.mos.jp','www.mcdonalds.co.jp',
 'www.saizeriya.co.jp','www.zetteria.jp','japan.kfc.co.jp','www.misterdonut.jp'
]);
for(const item of foodPrices){
 const id=item.brand+' / '+item.name;
 assert(!ids.has(id),'Duplicate product '+id);
 ids.add(id);
 for(const k of ['brand','name','ja','group','note'])assert(item[k].trim(),id+' missing '+k);
 assert(Number.isInteger(item.yen)&&item.yen>0,id+' needs a positive price');
 const u=new URL(item.url);
 assert(u.protocol==='https:'&&!u.username&&!u.password&&officialHosts.has(u.hostname),id+' needs an official Japanese source');
 assert.equal(new Date(item.checked).toISOString().slice(0,10),item.checked);
 const raw=item.note.match(/표시가 (\d+\.\d+)엔/);
 if(raw)assert.equal(item.yen,Math.floor(Number(raw[1])),id+' single-item rounding');
}
const product=(brand,group,city)=>foodPrices.filter(x=>x.brand===brand&&x.group===group&&priceApplies(x,{city}));
for(const [city,expected] of [['도쿄',363],['삿포로',363],['나고야',341],['오사카',341],['히로시마',341],['후쿠오카',341],['마쓰에',null],['나하',null]]){
 const menu=product('餃子の王将','meal',city);
 assert.equal(menu.length,expected===null?0:1);
 assert.equal(menu[0]?.yen??null,expected);
}
assert.equal(product('やよい軒','meal','오사카').length,0);
assert.equal(product('やよい軒','meal','도쿄')[0].yen,890);
assert.equal(product('7-ELEVEN','breakfast','삿포로').length,0);
assert.equal(product('7-ELEVEN','breakfast','도쿄')[0].yen,196);
assert(!product('LAWSON','meal','나하').some(p=>p.yen===545));
assert(product('FamilyMart','meal','오쓰').some(p=>p.ja==='【関西】牛丼'&&p.yen===598));
assert(product('FamilyMart','meal','마쓰에').some(p=>p.ja==='【中国・四国】牛丼'&&p.yen===598));
assert(!product('FamilyMart','meal','도쿄').some(p=>p.ja.includes('牛丼')));
const groups=['coffee','meal'],defaults=['ドトール','すき家'];
const stops=[375,600,750,1125,1400],coverage=stops.map(()=>0);
for(const q of GEO.plots){
 const shops=[...q.opts,...MEALS[q.title]||[]];
 const estimate=basket=>context.stayEstimate(q,12000,4,3,2,basket.map(x=>({...x,qty:1})),foodPrices,shops,routeReview);
 const available=estimate([]).byBrand;
 const choices=groups.map((group,i)=>{
  const items=foodPrices.filter(p=>p.group===group&&priceApplies(p,q)&&available.has(p.brand));
  assert(items.length,q.title+' missing '+group);
  for(const p of items)used.add(p);
  return items.sort((a,b)=>Number(b.brand===defaults[i])-Number(a.brand===defaults[i])||available.get(a.brand).m-available.get(b.brand).m||a.yen-b.yen);
 });
 stops.forEach((m,i)=>{if(choices.every(xs=>xs.some(p=>available.get(p.brand).m<=m)))coverage[i]++});
 const selected=choices.map(xs=>xs[0]);
 const key=selected.map((p,i)=>p.brand===defaults[i]?'original':'alternative').join('/');
 counts[key]=(counts[key]||0)+1;
 const result=estimate(selected);
 assert(result.complete,q.title+' invalid replacement');
 assert.equal(result.total,36000+6*(selected[0].yen+selected[1].yen));
 for(const p of foodPrices.filter(p=>available.has(p.brand)&&!priceApplies(p,q))){
  assert.equal(estimate([p]).missing[0]?.region,true,q.title+' incorrectly accepted '+p.name);
 }
}
assert.equal(GEO.plots.length,169);
assert.equal(coverage.at(-1),169);
for(const p of foodPrices.filter(p=>groups.includes(p.group)))assert(used.has(p),'No matching shop for '+p.name);
console.log('Verified',foodPrices.length,'food prices. Coffee/meal by station',counts);
console.log('Maximum one-way distance per stop (m)',Object.fromEntries(stops.map((m,i)=>[m,coverage[i]])));
