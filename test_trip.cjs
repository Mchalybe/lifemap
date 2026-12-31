const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8');
const scope={window:{}};
for(const n of ['geo','feed','route-review'])vm.runInNewContext(read(n),scope);
vm.runInNewContext(read('app').split('function prefs()')[0]+['taste','morning-data','morning-view','trip'].map(read).join('\n')+
 '\nthis.byArea=morningData;this.areas=cities;this.data=live;',scope);
const {byArea,areas,data,tripRender,tripTotals,morningStudy}=scope;
const ja=data.ja.list[0];
let checks=0;
for(const cap of [350,415])for(const city of areas){
 const d=byArea(city,cap);
 for(const r of d.rows)for(const mode of ['price','bean']){
  const personal=mode==='price'?r.cheap:r.arabica;
  const html=tripRender(d,r,mode);
  assert(html.includes('https://www.genrank.com/ja-jp/q/'+ja.slug)&&html.includes(ja.week));
  assert(!/NaN|undefined|Infinity|null엔/.test(html));
  assert.equal(html.includes('data-trip-peer'),d.total>1);
  for(const n of [1,3,14]){
   const t=tripTotals(d,r,mode,n);
   if(t.top)assert(d.leaders.includes(t.top.shop.b));
   assert.equal(t.yen,personal?.price!=null&&r.top?.price!=null?(personal.price-r.top.price)*n:null);
   assert.equal(t.meters,personal&&r.top?(personal.m-r.top.m)*n:null);
   checks++;
  }
 }
}
const stations=[{title:'테스트',city:'도쿄',opts:[['a',100],['b',200],['c',310],['d',151]].map(([b,m])=>({g:0,b,m,ref:b}))}];
const coffee=[['a',5,450],['b',5,415],['c',2,300],['d',5,null]].map(([b,n,price])=>({b,n,price,label:b,url:'https://example.org',arabica:b==='b'}));
const study=()=>morningStudy(stations,coffee,{},ja,'',350,5);
let d=study(),r=d.rows[0];
assert.equal(d.leaders.length,3);
assert.equal(r.top.b,'b');
assert.equal(r.aiUnknown,true);
const html=tripRender(d,r,'price');
assert(html.includes('345엔')&&html.includes('330m 더 걸어요')&&html.includes('가격 미확인'));
assert(tripRender(d,r,'bean').includes('같아요'));
for(const n of [0,1.5,15])assert.throws(()=>tripTotals(d,r,'price',n),/Invalid trip/);
coffee[3].n=6;
d=study();r=d.rows[0];
assert.equal(tripTotals(d,r,'price',3).yen,null);
assert.equal(tripTotals(d,r,'price',3).meters,477);
assert(tripRender(d,r,'price').includes('가격 차이 미확인'));
for(const c of coffee)c.n=0;
d=study();r=d.rows[0];
assert.equal(tripTotals(d,r,'price',3).top,null);
assert(tripRender(d,r,'price').includes('언급을 확인할 수 없어요'));
const root={hidden:true,querySelector:()=>null};
scope.document={getElementById:()=>root};
let storage='99';
scope.localStorage={getItem:()=>storage,setItem:(_,v)=>storage=v};
const bind=()=>scope.tripBind(d,r,'price',()=>{});
const change=n=>root.onchange({target:{matches:s=>s==='[data-trip-days]',value:n}});
bind();
assert(!root.hidden&&root.innerHTML.includes('value="3" selected'));
change('7');
assert.equal(storage,'7');
change('0');
assert.equal(storage,'7');
vm.runInNewContext('tripDays=undefined',scope);
bind();
assert(root.innerHTML.includes('value="7" selected'));
scope.localStorage=null;
vm.runInNewContext('tripDays=undefined',scope);
bind();
change('14');
assert(root.innerHTML.includes('value="14" selected'));
console.log('Trip comparison verified:',checks,'real trip scenarios, tied leaders, missing prices and zero mentions');
