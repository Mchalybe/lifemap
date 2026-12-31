// Official consumer lookup paths reviewed 2026-12-31. No inventory requests,
// embedded shop pages, API credentials, geolocation or transmission of the cart.
// https://www.daiso-sangyo.co.jp/company/oneprice
// https://www.sej.co.jp/about_link.html
// https://www.matsukiyococokara-online.com/rule
(()=>{
 // JAN values checked on the product pages in life-prices.js. The numeric item
 // IDs used by Can Do, Watts and Welcia are not the retail barcode numbers.
 const jan={
  'netshop.cando-web.co.jp':{
   '000000024594':'4510085533530','000000038317':'4571623939566','000000040249':'4550163018122',
   '000000033471':'4571623939733','000000023447':'4986614266482'
  },
  'watts-online.jp':{
   28939:'4526112211401',10006:'4968988077994',13563:'4580004041460',
   5632:'4978929459055',2499:'4964549022953',22825:'4905687192368'
  },
  'www.e-welcia.com':{
   197487:'4971710573145',196606:'4589546890802',207361:'4573626221457',
   115202:'4901301236043',192594:'4580654481166',172152:'4901301395092'
  }
 };
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const external=(url,text)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' ↗</a>';
 function lookup(item){
  let u;
  try{u=new URL(item.url)}catch{return {}}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return {};
  const id=u.pathname.split('/').at(-1);
  if(!/^\d+$/.test(id))return {};
  const matsu=['マツモトキヨシ','ココカラファイン'].includes(item.brand)&&u.hostname==='www.matsukiyococokara-online.com'&&/^\/store\/catalog\/product\/view\/id\/\d{13}$/.test(u.pathname);
  const daiso=item.brand==='ダイソー'&&u.hostname==='jp.daisonet.com'&&/\/products\/\d{13}$/.test(u.pathname);
  return {code:matsu||daiso?id:jan[u.hostname]?.[id],page:matsu?u.origin+u.pathname:null};
 }
 function advice(brand,page){
  if(page)return ['web','공식몰에서 매장 재고 보기',
   '상품 페이지에서 ‘店舗の在庫情報はこちら’를 누른 뒤 방문할 지점을 확인하세요. 온라인 재고와 매장 재고는 달라요.',
   page,'공식 상품 페이지'];
  if(brand==='ダイソー')return ['app','다이소 앱으로 재고 찾기',
   '일본 DAISO 앱에서 지점을 고르고 일본어 상품명으로 검색하세요. 전날 밤 기준이며 일부 지점은 제외돼요. 전화 재고 문의는 받지 않아요.',
   'https://www.daiso-sangyo.co.jp/app','공식 앱 안내'];
  if(brand==='7-ELEVEN')return ['app','세븐일레븐 앱으로 재고 찾기',
   '일본 세븐일레븐 앱 왼쪽 위 메뉴에서 ‘商品一覧・在庫検索’을 열고 상품명으로 검색하세요. 상품 상세에서 매장별 재고를 확인하세요. 검색되지 않으면 직원에게 문의하세요.',
   'https://faq.sej.co.jp/article/?knowledge_id=cidqbqkvr0h8m5o3ut50','세븐일레븐 공식 안내'];
  if(brand==='キャンドゥ')return ['ask','매장에서 재고 묻기',
   '온라인몰 재고는 매장과 달라요. 전화나 문의 양식으로는 확인할 수 없으니 방문 시 직원에게 상품 코드를 보여 주세요.',
   'https://www.cando-web.co.jp/faq/item/','공식 문의 안내'];
  if(brand==='ワッツ')return ['ask','매장에서 재고 묻기',
   '왓츠 사이트와 앱에는 매장 재고 조회 기능이 없어요. 매장 직원에게 묻거나 공식 문의 양식을 이용하세요.',
   'https://www.watts-jp.com/faq-contact/','공식 문의 안내'];
  if(brand==='LAWSON')return ['ask','매장에서 판매 여부 묻기',
   '로손은 재고 변동 때문에 방문 전 수량을 확답하기 어렵다고 안내해요. 방문 시 직원에게 물어보세요.',
   'https://lawson-faq.lawson.co.jp/faq/show/1215?category_id=10&site_domain=default','로손 공식 안내'];
  return ['ask','매장에서 판매 여부 묻기',
   ['ウエルシア','マツモトキヨシ','ココカラファイン'].includes(brand)?'온라인몰 재고와 지점 재고는 달라요. 직원에게 아래 내용을 보여 주세요.':'이 지점의 판매 여부는 직원에게 아래 문장을 보여 주고 확인하세요.'];
 }
 window.stockCheck=product=>{
  if(!product?.brand||typeof product.ja!=='string'||!product.ja.trim())return '';
  const {code,page}=lookup(product);
  const [method,title,hint,url,caption]=advice(product.brand,page);
  const locator=Object.hasOwn(window.storeLocators||{},product.brand)&&window.storeLocators[product.brand];
  const links=[url&&external(url,caption),typeof locator==='string'&&/^https:\/\//.test(locator)&&external(locator,'공식 매장 찾기')].filter(Boolean);
  const name=esc(product.ja);
  const copy=(value,label)=>'<button type="button" data-stock-copy="'+value+'">'+label+'</button>';
  return '<details class="stockCheck" data-stock-method="'+method+'"><summary>'+title+'</summary>'+
   '<p>'+hint+'</p><p lang="ja">すみません、<b data-stock-name>'+name+'</b>は今ありますか？</p>'+
   (code?'<p>JAN 상품 코드 <bdi data-stock-jan>'+code+'</bdi></p>':'')+
   '<div class="stockActions">'+copy('name','일본어 상품명 복사')+(code?copy('jan','코드 복사'):'')+'</div>'+
   '<small role="status"></small>'+(links.length?'<p>'+links.join(' · ')+'</p>':'')+'</details>';
 };
 if(typeof document==='undefined')return;
 document.addEventListener('click',async event=>{
  const button=event.target.closest?.('.stockCheck button[data-stock-copy]');
  if(!button)return;
  const panel=button.closest('.stockCheck'),isJan=button.dataset.stockCopy==='jan';
  const field=panel.querySelector(isJan?'[data-stock-jan]':'[data-stock-name]');
  const status=panel.querySelector('[role="status"]');
  try{
   await navigator.clipboard.writeText(field.textContent);
   status.textContent=isJan?'JAN 코드를 복사했어요.':'일본어 상품명을 복사했어요.';
  }catch{
   status.textContent='자동 복사가 안 돼요. 위 내용을 길게 눌러 복사하세요.';
   const selection=window.getSelection?.();
   if(selection)selection.selectAllChildren(field);
  }
 });
})();
