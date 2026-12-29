// Prices are online product examples, never inventory. Prices include tax.
const shopNames=['카페','편의점','생활잡화','뷰티'];
const mat='https://www.matsukiyococokara-online.com/store/catalog/product/view/id/';
const matsu=[
 ['일반 화장솜','ナチュラル ピュアコットン',283,248,mat+'4973560041720'],
 ['대형 화장솜','大きめサイズ ピュアコットン',360,130,mat+'4973202205060'],
 ['클렌징 시트','うるおいメイク落としシート',360,60,mat+'4582220482317'],
 ['클렌징 젤','ハトムギクレンジングジェル',1078,500,mat+'4571167614707']
];
const catalog=[null,{
 'LAWSON':[['참치마요','手巻おにぎり シーチキンマヨネーズ',171,1,'https://www.lawson.co.jp/recommend/original/detail/1532767_1996.html'],['가라아게 5개','からあげクン レギュラー',288,1,'https://www.lawson.co.jp/recommend/original/detail/1390563_1996.html']],
 'FamilyMart':[['참치마요','手巻 シーチキンマヨネーズ',198,1,'https://www.family.co.jp/goods/omusubi.html'],['파미치키','ファミチキ',259,1,'https://www.family.co.jp/goods/friedfoods/0253116']],
 '7-ELEVEN':[['참치마요','手巻おにぎり ツナマヨネーズ',196.56,1,'https://www.sej.co.jp/products/a/item/041909'],['나나치키','ななチキ',250.56,1,'https://www.sej.co.jp/products/a/item/150398']]
},{
 'キャンドゥ':[['부드러운 수세미','キッチンスポンジ ソフト 6個入',110,6,'https://netshop.cando-web.co.jp/view/item/000000035315'],['냉동 지퍼백 M','フリーザーバッグＭ 12Ｐ',110,12,'https://netshop.cando-web.co.jp/view/item/000000016201']],
 'ダイソー':[['부드러운 수세미','キッチンスポンジ ソフト 8個',110,8,'https://jp.daisonet.com/products/4550480269085'],['냉동 지퍼백 M','フリーザーバッグ M 13枚',110,13,'https://jp.daisonet.com/products/4550480315119']],
 'ワッツ':[['부드러운 수세미','ソフトスポンジ 5P',110,5,'https://watts-online.jp/products/2163'],['냉동 지퍼백 M','フリーザーバッグ M 10枚 チンチラ柄',110,10,'https://watts-online.jp/collections/new/products/52989']]
},{'ウエルシア':[
 ['일반 화장솜','天然コットンパフ 240枚',272.8,240,'https://www.e-welcia.com/product/182445'],
 ['대형 화장솜','ロージーローザ 大きめコットン 72枚',352,72,'https://www.e-welcia.com/category/52075?pageno=1'],
 ['클렌징 시트','ビオレ クリアふきとりシート 32枚',1089,32,'https://www.e-welcia.com/index.php/category/52011?pageno=6'],
 ['클렌징 젤 리필','エリクシール クリアホットクレンジングジェル AD つめかえ用 160mL',1595,160,'https://www.e-welcia.com/product/173568']
 ],'マツモトキヨシ':matsu,'ココカラファイン':matsu}];
const requests=[null,['참치마요 주먹밥','치킨 한 팩'],['수세미','지퍼백 M'],['일반 화장솜','대형 화장솜','클렌징 시트','클렌징 젤']];
const units=[null,['개','팩'],['개','장'],['장','장','장','mL']];
const packs=[null,[1,1],[6,12],[100,0,30,0]];
const spending=[0,500,330,700];
const cash=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2})+'엔';
function quote(i,b,qty){
 const goods=catalog[i]?.[b];
 if(!goods||!qty.some(Boolean)||qty.some(x=>!Number.isInteger(x)||x<0||x>999))return null;
 const lines=goods.flatMap(([title,jp,price,size,url],k)=>{
  if(!qty[k])return [];
  const n=Math.ceil(qty[k]/size);
  return [{title,jp,price,size,url,n,unit:units[i][k],left:n*size-qty[k],cost:Math.round(n*price*100)}];
 });
 return {lines,cost:lines.reduce((a,l)=>a+l.cost,0)/100};
}
function shopRoutes(i,qty,cap,near=current.p){
 const out=[];
 for(const {b,v} of choices[i]){
  const bill=quote(i,b,qty);if(!bill)continue;
  const route=p=>p.opts.find(o=>o.b===b);
  const here=route(near);
  const best=plots.filter(p=>p.city===near.city).map(p=>({p,s:route(p)})).filter(r=>r.s&&r.s.m<=limit*75).sort((a,b)=>a.s.m-b.s.m)[0];
  const local=here&&here.m<=limit*75;
  const r=local?{p:near,s:here}:best||(here?{p:near,s:here}:null);
  const band=local?0:best?1:here?2:3;
  out.push({b,v,...bill,r,band,over:bill.cost>cap});
 }
 return out.sort((a,b)=>a.band-b.band||Number(a.over)-Number(b.over)||a.cost-b.cost||b.v-a.v||(a.r?.s.m||0)-(b.r?.s.m||0));
}
function basketText(row){
 return row.lines.map(l=>l.jp+' × '+l.n).join('\n')+'\nこちらの商品はありますか？';
}
function bagKey(i){return 'life:bag:'+i+':'+(origin[i]||'any')}
function lastBag(i){
 try{
  const data=JSON.parse(localStorage.getItem(bagKey(i)));
  if(data&&Number.isInteger(data.cap)&&data.cap>=0&&data.cap<=99999&&Array.isArray(data.qty)&&data.qty.length===packs[i].length&&data.qty.some(Boolean)&&data.qty.every(n=>Number.isInteger(n)&&n>=0&&n<=999))return {...data,custom:true};
 }catch{}
 return {qty:[...packs[i]],cap:spending[i]};
}
function shopSheet(i){
 const saved=lastBag(i),qty=saved.qty;let cap=saved.cap,picked='';
 show(['','한 끼 예산 맞추기','필요한 만큼 사기','여행용 뷰티 장보기'][i],'<div id="basket"><p>'+['','아래는 한 번에 살 수량이에요. 인원 버튼으로 한 명당 한 개씩 담아 보세요.','필요한 개수를 입력하세요. 묶음 수와 남는 양을 비교해요.','화장솜 크기와 클렌징 제형을 선택하세요. 한 번에 살 최소량을 넣으면 포장 단위로 계산해요.'][i]+'</p><div id="samples"></div><div id="amounts"></div><label>총예산 · 엔 <input id="allowance" type="number" inputmode="numeric" min="0" max="99999" value="'+cap+'"></label><div id="totals" role="status"></div><div class="stash"><button id="keepBag">이 구성 기억하기</button><button id="clearBag">예시로 초기화</button></div><small id="bagNotice" role="status"></small><div id="shopDetail"></div></div>');
 const box=$('basket');
 const examples=[null,[['혼자',[1,1]],['둘이서',[2,2]],['셋이서',[3,3]]],[['짧은 여행',[1,5]],['한 달 살기',[6,12]],['넉넉하게',[12,24]]],[['시트형',[100,0,30,0]],['젤 타입',[100,0,0,100]],['대형 화장솜',[0,100,30,0]]]][i];
 $('samples').innerHTML=examples.map(([t],k)=>btn('sample',k,t,false)).join('');
 $('amounts').innerHTML=qty.map((v,k)=>'<label>'+requests[i][k]+' · '+units[i][k]+'<input type="number" inputmode="numeric" min="0" max="999" data-qty="'+k+'" value="'+v+'"></label>').join('');
 function paint(){
  const rows=shopRoutes(i,qty,cap);
  const row=rows.find(r=>r.b===picked)||rows[0];
  $('samples').querySelectorAll('button').forEach((el,k)=>el.setAttribute('aria-pressed',String(examples[k][1].join()===qty.join())));
  const err=box.querySelector('input:invalid')||[...box.querySelectorAll('input')].some(el=>el.value==='');
  $('keepBag').disabled=!!err||!row;
  $('bagNotice').textContent='';
  if(!row||err){$('totals').textContent=err?'수량은 0~999, 예산은 0~99,999 사이 정수로 입력하세요.':'원하는 품목을 한 가지 이상 담아 주세요.';$('shopDetail').innerHTML='';return}
  const {r,band,cost,b}=row;
  const path=r=>r.r?(r.band===1?'다른 역 · ':r.band===2?'시간 초과 · ':'')+esc(r.r.p.title)+'역 '+r.r.s.m+'m':'도시 내 도보 후보 미확인';
  $('totals').innerHTML='<b>'+cash(cost)+'</b> · '+cash(Math.abs(cap-cost))+(row.over?' 초과':' 남음')+(i===1&&f[1]?' <small>주 '+f[1]+'번이면 '+cash(cost*f[1])+'</small>':'');
  const lines=row.lines.map(l=>'<section><b>'+l.title+' × '+l.n+(i===1?'':'묶음')+'</b>　'+cash(l.cost/100)+'<br><small>'+l.size+l.unit+'당 '+cash(l.price)+(i===1?'':' · '+l.unit+'당 '+cash(l.price/l.size)+' · '+l.left+l.unit+' 남음')+'</small><br>'+link(l.url,'공식 상품과 가격 확인')+'</section>').join('');
  $('shopDetail').innerHTML='<small>현재 역 도보권 → 다른 역 도보권 → 한도 밖 순서예요. 같은 범위에서는 예산과 가격을 우선해요.</small>'+rows.map(q=>'<button class="shopRow" data-shop="'+esc(q.b)+'" aria-pressed="'+(q===row)+'"><span>'+labels[q.b]+'<small>'+path(q)+'</small></span><b>'+cash(q.cost)+'</b></button>').join('')+
   '<p class="fine">공식 '+(i===1?'식품 표시가 · 세금 반올림과 지역별 차이 있음':i===2?'온라인몰 표시가 · 배송비 제외':b==='ウエルシア'?'웰시아 온라인몰 가격 · 젤은 리필용':'마쓰키요·코코카라 공동 온라인몰 가격')+' · 지점별 판매 여부와 재고는 미확인입니다.</p>'+lines+
   '<p class="shopJP" lang="ja">'+esc(basketText(row))+'</p><button id="saveBasket">일본어 목록 저장 ↓</button>'+
   (r?'<button class="solid" id="takeBasket">'+esc(r.p.title)+'역 · '+labels[b]+' 지정하기 →</button><small>선택한 역과 체인을 지도에 적용해요. 품목 수량은 이번 계산에만 사용해요.</small>':'')+measurement(i,b);
  for(const button of $('shopDetail').querySelectorAll('[data-shop]'))button.onclick=()=>{picked=button.dataset.shop;paint();$('shopDetail').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
  $('saveBasket').onclick=()=>download('생활번역기-'+labels[b]+'.txt',[labels[b],basketText(row),cash(cost)+' · 공식 표시가 기준, 재고 미확인',path(row),r?walk(r.p,r.s):'',...row.lines.map(l=>l.url),'© OpenStreetMap contributors'].join('\n'));
  if(r)$('takeBasket').onclick=()=>{beforeTry=null;selected=r.p.title;locks[i]=b;if(!f[i])f[i]=1;activeHabit=i;modal.close();render();document.querySelector('.mapbox').scrollIntoView({block:'start'})};
 }
 $('keepBag').onclick=()=>{
  try{
   localStorage.setItem(bagKey(i),JSON.stringify({qty,cap}));
   front(i,current.stops[i]);
   $('bagNotice').textContent=(origin[i]||shopNames[i])+' 수량과 예산을 이 브라우저에 저장했어요.';
  }catch{$('bagNotice').textContent='브라우저에 저장할 수 없어요.'}
 };
 $('clearBag').onclick=()=>{
  try{localStorage.removeItem(bagKey(i))}catch{}
  picked='';packs[i].forEach((v,k)=>{qty[k]=v;box.querySelector('[data-qty="'+k+'"]').value=v});
  cap=spending[i];$('allowance').value=cap;paint();front(i,current.stops[i]);
  $('bagNotice').textContent='처음 예시로 돌아왔어요.';
 };
 box.oninput=()=>{for(const el of box.querySelectorAll('[data-qty]'))qty[+el.dataset.qty]=+el.value;cap=+$('allowance').value;picked='';paint()};
 for(const button of $('samples').querySelectorAll('button'))button.onclick=()=>{examples[+button.dataset.sample][1].forEach((v,k)=>{qty[k]=v;box.querySelector('[data-qty="'+k+'"]').value=v});picked='';paint()};
 paint();
}
