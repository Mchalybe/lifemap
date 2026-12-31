const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{},URL};
const run=n=>vm.runInNewContext(fs.readFileSync(__dirname+'/docs/'+n+'.js','utf8'),context);
for(const name of ['life-prices','food-prices','locators','stock'])run(name);
const {foodPrices,lifePrices,stockCheck}=context.window;
const method={},codes=new Set();
for(const product of [...lifePrices,...foodPrices]){
 const html=stockCheck(product),type=html.match(/data-stock-method="(app|web|ask)"/)?.[1];
 assert.ok(type,product.name);
 method[type]=(method[type]||0)+1;
 assert(html.includes(product.ja.replaceAll('&','&amp;')));
 assert(html.includes('は今ありますか？'));
 assert(!html.includes('undefined')&&!html.includes('재고 있음'));
 for(const [,u] of html.matchAll(/href="([^"]+)"/g))assert.equal(new URL(u).protocol,'https:');
 const code=html.match(/data-stock-jan>(\d+)</)?.[1];
 if(lifePrices.includes(product)){
  assert.match(code,/^\d{13}$/,product.ja);
  const sum=[...code].reduce((s,d,i)=>s+Number(d)*(i%2?3:1),0);
  assert.equal(sum%10,0,product.ja+' JAN checksum');
  codes.add(code);
 }else assert.equal(code,undefined);
 if(['マツモトキヨシ','ココカラファイン'].includes(product.brand)){
  assert.equal(type,'web');
  assert(html.includes(product.url)&&html.includes('店舗の在庫情報はこちら'));
 }
 if(product.brand==='ダイソー')assert(type==='app'&&html.includes('전날 밤'));
 if(product.brand==='7-ELEVEN')assert(type==='app'&&html.includes('商品一覧・在庫検索'));
 if(product.brand==='キャンドゥ')assert(type==='ask'&&html.includes('전화'));
}
assert.equal(stockCheck(null),'');
assert.equal(stockCheck({brand:'7-ELEVEN'}),'');
const fake=stockCheck({brand:'マツモトキヨシ',ja:'<img onerror="x">',url:'https://evil.example/store/catalog/product/view/id/4901301395092'});
assert(!fake.includes('evil.example')&&!fake.includes('<img')&&!fake.includes('data-stock-jan'));
assert(fake.includes('&lt;img'));
const linked=lifePrices.filter(p=>p.ja.includes('モイストリペアシートマスク'));
assert(linked.length>=3&&linked.every(p=>stockCheck(p).includes('4901301395092')));
console.log('Stock guides checked:',method,'distinct JAN codes:',codes.size);
