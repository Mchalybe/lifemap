const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({document:{addEventListener(){}},window:{},URL});
for(const name of ['rooms','stays','hotel-sites'])vm.runInContext(fs.readFileSync(__dirname+'/docs/'+name+'.js','utf8'),ctx);
for(const v of ['¥36,500','￥３６，５００','36500.00','JPY 36500','36500엔','36,500円'])assert.equal(ctx.yenTotal(v),36500);
for(const v of ['₩36500','0','-1','3.65','36 500','30000+6500','1,23,456','¥500 800','10,000,000'])assert.equal(ctx.yenTotal(v),null);
const params={station:{jp:'上野',city:'도쿄'},hotel:{jp:'東横イン',ll:[35.4567,139.1234]},party:2,checkin:'2027-01-09',checkout:'2027-01-12'};
const u=new URL(ctx.roomSearch(params));
assert.equal(u.origin,'https://www.booking.com');
assert.equal(u.searchParams.get('checkin'),params.checkin);
assert.match(u.searchParams.get('ss'),/東横イン.*上野/);
assert(!u.href.includes('35.4567'));
const refs=new Set(ctx.window.STAYS.map(h=>h[6]));
for(const [ref,link] of Object.entries(ctx.window.hotelSites)){
 assert(refs.has(ref));
 const u=new URL(link);
 assert.equal(u.protocol,'https:');assert(!u.username&&!u.password&&!u.search&&!u.hash);
}
console.log(Object.keys(ctx.window.hotelSites).length,'lodging links, date transfer and yen totals verified');
