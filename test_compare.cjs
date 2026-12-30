const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={};
vm.runInNewContext(fs.readFileSync(__dirname+'/docs/walking.js','utf8'),context);
const shop=(m,hits,n)=>({door:{m},hits,signal:{n}});
const near=shop(58,0,4),match=shop(65,2,3),ai=shop(120,1,5),tied=shop(130,2,5);
const rows=[near,match,ai,tied];
for(const [order,expected] of [
 ['near',[near,match,ai,tied]],
 ['taste',[match,tied,ai,near]],
 ['ai',[ai,tied,near,match]]
]){
 const ranked=context.rankWalks(rows,order);
 assert.deepEqual([...ranked],expected);
 assert.equal(rows[0],near);
 assert.equal(context.rankWalks([],order).length,0);
}
assert.equal(context.rankWalks([near,shop(58,1,1)],'near')[0].hits,1);
console.log('Same-origin ranking, ties and empty sets verified.');
