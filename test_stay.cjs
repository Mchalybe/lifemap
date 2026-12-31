const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope={window:{}};
const run=name=>vm.runInNewContext(fs.readFileSync(__dirname+'/docs/'+name+'.js','utf8'),scope);
for(const name of ['geo','meals','route-review','stay-budget'])run(name);
const estimate=scope.stayEstimate;
const station={title:'test'};
const goods=[{name:'cup',brand:'A',yen:300},{name:'snack',brand:'A',yen:120},{name:'meal',brand:'B',yen:480}];
const basket=[{...goods[0],qty:2},{...goods[1],qty:1,once:true},{...goods[2],qty:1,once:true}];
const shops=[{b:'A',ref:'far',m:200},{b:'A',ref:'near',m:100},{b:'B',ref:'other',m:150}];
const calc=(list=basket,physical=shops,review={})=>estimate(station,12000,4,3,2,list,goods,physical,review);
const sample=calc();
scope.window.priceApplies=p=>p.name!=='cup';
assert.equal(calc().missing[0].region,true);
assert.equal(calc().complete,false);
delete scope.window.priceApplies;
assert.equal(sample.lodging,36000);
assert.equal(sample.goods,2400);
assert.equal(sample.total,40800);
assert.equal(sample.complete,true);
assert.equal(sample.stops.length,2);
assert.equal(sample.visits,4);
assert.equal(sample.meters,900);
assert.equal(sample.walk,44);
assert.equal(sample.lines[0].shop.ref,'near');
assert.equal(calc([...basket].reverse()).walk,44);
const repeat=calc([basket[0],basket[0]]);
assert.equal(repeat.goods,3600);
assert.equal(repeat.visits,3);
assert.equal(repeat.stops.length,1);
assert.equal(repeat.walk,32);
assert.equal(calc(basket,shops,{test:{ref:'near',indoor:true}}).lines[0].shop.ref,'far');
const partial=calc(basket,shops.slice(0,2));
assert.equal(partial.complete,false);
assert.equal(partial.missing.length,1);
assert.equal(partial.visits,3);
assert.equal(partial.lines[2],null);
assert.equal(calc([{name:'cup',brand:'B',qty:1}]).complete,false);
assert.equal(calc([]).total,36000);
assert.equal(calc([]).walk,0);
assert.equal(estimate(station,null,0,3,2,[],goods,[]).complete,false);
assert.equal(estimate(station,1000,null,3,2,[],goods,[]).complete,false);
const {GEO,MEALS,routeReview}=scope.window;
let hits=0,missing=0;
for(const p of GEO.plots){
 const shops=[...p.opts,...MEALS[p.title]||[]];
 const example=[{brand:'ドトール',name:'coffee',yen:300},{brand:'すき家',name:'lunch',yen:480}];
 const result=estimate(p,12000,4,3,2,example.map(it=>({...it,qty:1})),example,shops,routeReview);
 assert.ok(result.total>=36000&&result.total<=40680);
 if(result.complete){hits++;assert.equal(result.total,40680)}else missing++;
 assert.equal(result.stops.length,new Set(result.stops.map(s=>s.shop.ref)).size);
 for(const {shop} of result.stops){
  assert.ok(shops.includes(shop));
  assert.ok(!routeReview?.[p.title]?.indoor||shop.ref!==routeReview[p.title].ref);
 }
}
assert.ok(hits&&missing);
run('food-prices');run('life-prices');
const catalog=[...scope.window.foodPrices,...scope.window.lifePrices];
assert.equal(new Set(catalog.map(p=>JSON.stringify([p.brand,p.name]))).size,catalog.length);
const stores=GEO.plots.map(s=>[...s.opts,...MEALS[s.title]||[]]);
let unmapped=0;
for(const p of catalog){
 assert.ok(p.name&&p.brand&&Number.isInteger(p.yen)&&p.yen>0);
 const index=stores.findIndex((group,i)=>scope.stayPriceValid(p,GEO.plots[i])&&group.some(s=>s.b===p.brand));
 const it={name:p.name,brand:p.brand,qty:2,once:true};
 if(index===-1){
  unmapped++;
  for(const [i,s] of GEO.plots.entries()){
   const absent=estimate(s,15000,3,5,3,[it],catalog,stores[i]);
   assert.equal(absent.complete,false);
   assert.equal(absent.missing.length,1);
  }
  continue;
 }
 const result=estimate(GEO.plots[index],15000,3,5,3,[it],catalog,stores[index]);
 assert.equal(result.total,75000+6*p.yen);
 assert.equal(result.visits,1);
 assert.equal(result.lines[0].shop.b,p.brand);
}
console.log('Catalog entries checked:',catalog.length,'of which unmapped:',unmapped);
console.log('Stay estimates:',GEO.plots.length,'stations,',hits,'complete and',missing,'incomplete for sample basket');
