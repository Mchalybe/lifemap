const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/docs/'+name+'.js','utf8');
const scope={window:{}};
for(const name of ['geo','feed','route-review'])vm.runInNewContext(read(name),scope);
vm.runInNewContext(read('app').split('function prefs()')[0]+read('taste')+read('morning-data')+'\n'+read('morning-friend'),scope);
const pair=scope.morningPair, keys=['price','bean'];
let cases=0,reverse=false;
for(const cap of [350,415]){
 const rows=scope.morningData('',cap).rows;
 for(const row of rows){
  const {cheap,arabica}=row;
  if(!cheap||!arabica||cheap.ref===arabica.ref||!arabica.price){
   assert.equal(pair(row,cap,'price','bean'),null);
   continue;
  }
  if(cheap.m>arabica.m)reverse=true;
  const shop={price:cheap,bean:arabica};
  for(const a of keys)for(const b of keys){
   const preferred=pair(row,cap,a,b);
   assert.equal(preferred.key,a===b?a:row.both?'bean':'price');
   for(const k of keys){
    const decision=pair(row,cap,a,b,k);
    if(a===b&&k!==a){assert.equal(decision,null);continue}
    assert.equal(decision.shop.ref,shop[k].ref);
    assert.equal(decision.total,2*shop[k].price);
    assert.equal(decision.excess,Math.max(0,shop[k].price-cap));
    assert.equal(decision.both,shop[k].arabica&&shop[k].price<=cap);
    for(const [name,original] of [['mine',a],['friend',b]]){
     assert.equal(shop[original].price+decision[name].yen,decision.total/2);
     assert.equal(shop[original].m+decision[name].metres,decision.shop.m);
    }
    cases++;
   }
  }
 }
}
const row=scope.morningData('',350).rows.find(r=>r.title==='오카치마치');
const plan=pair(row,350,'price','bean','bean');
assert.equal(plan.total,830);
assert.equal(plan.excess,65);
assert.equal(plan.mine.metres,133);
assert.equal(plan.mine.yen,115);
assert.equal(plan.friend.metres,0);
assert.equal(pair(row,351,'price','bean'),null);
assert.equal(pair(row,350,'other','bean'),null);
assert.equal(pair({...row,arabica:{...row.arabica,price:null}},350,'price','bean'),null);
assert.equal(pair({...row,cheap:{...row.cheap,m:376}},350,'price','bean'),null);
assert.ok(cases>0&&reverse);
console.log('Pair choices checked:',cases);
