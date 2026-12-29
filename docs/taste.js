/* Independently checked menu facts. A missing tag is unknown, never a negative rating. */
const reasons=[
 ['한 잔 가격','날마다 바뀌는 원두','아라비카 원두','직화 로스팅','부드러운 맛','아침 빵 서비스','쓴맛이 적은 커피','디카페인 변경'],
 ['도시락','주먹밥','치킨·튀김','디저트','매장 커피','소프트아이스크림'],
 ['수납·정리','주방용품','만들기·공예','문구'],
 ['화장품','생활용품','식품','자체 브랜드']
];
const facts=[
 [[1,2],'브루드 커피 Short · 415엔부터','https://menu.starbucks.co.jp/4524785000032',415,'ブリュード コーヒー、ショートサイズ'],
 [[5],'오전 11시까지 음료 주문 시 빵 선택','https://www.komeda.co.jp/menu/morning_komeda.html',null,'コメダブレンド'],
 [[1],'오늘의 커피 Short · 430엔','https://www.tullys.co.jp/menu/drink/coffee/todays.html',430,'本日のコーヒー、ショートサイズ'],
 [[3,4],'블렌드 S · 300엔','https://www.doutor.co.jp/app/dcs/menu/detail/20110907153810.html',300,'ブレンドコーヒー、Sサイズ','https://www.doutor.co.jp/dcs/taste/roast.html'],
 [[0,1,2],'도시락과 오니기리, 치킨','https://www.sej.co.jp/products/a/bento/',null,null,'https://www.sej.co.jp/products/a/onigiri/','https://www.sej.co.jp/products/a/item/150398'],
 [[0,1,2,3,4],'도시락부터 튀김·디저트까지','https://www.lawson.co.jp/recommend/original/'],
 [[0,1,2,3,4],'간편식과 파미치키','https://www.family.co.jp/goods.html',null,null,'https://www.family.co.jp/goods/friedfoods/0253116.html'],
 [[2,3,4,5],'치킨과 소프트아이스크림','https://www.ministop.co.jp/syohin/'],
 [[0,1,2,3],'수납 바구니와 주방 소품','https://jp.daisonet.com/'],
 [[2],'공예 재료와 만들기 레시피','https://www.seria-group.com/campaign/recipe/docs/Wet_tissue_case.pdf'],
 [[0,1,2],'수납·주방용품과 공예 도구','https://netshop.cando-web.co.jp/',null,null,'https://netshop.cando-web.co.jp/view/item/000000035315'],
 [[0,1,2,3],'수납·주방·문구·공예','https://watts-online.jp/'],
 [[0,2,3],'웰시아 식품과 뷰티 상품','https://www.welcia-yakkyoku.co.jp/karadatokurashi/about/',null,null,'https://www.e-welcia.com/category/52011'],
 [[0,1,2,3],'화장품·잡화·식품과 자체 브랜드','https://www.cosmospc.co.jp/shop/shop-search.html?city=fukuoka&pref=fukuoka',null,null,'https://www.cosmospc.co.jp/'],
 [[0,1,2,3],'마쓰키요·코코카라 공동 온라인몰','https://www.matsukiyococokara-online.com/store/'],
 [[0,1,2,3],'마쓰키요·코코카라 공동 온라인몰','https://www.matsukiyococokara-online.com/store/']
];
let why=[[0,2],[],[],[]],origin=['메가커피','','',''],budget=350;
const drinks=['따뜻한 커피','아이스커피','아이스 두유 라테'];
const budgets=[300,350,400,415,420,430,450,475,500,530,600];
let drink=0;
const menus=[facts.slice(0,4),[
 [[1,2],'아이스 브루드 커피 Short · 415엔부터','https://menu.starbucks.co.jp/4524785000018',415,'アイスのブリュード コーヒー、ショートサイズ'],
 [[], '아이스커피 · 지점 메뉴 확인 필요','https://www.komeda.co.jp/menu/',null,null],
 [[], '아이스커피 Short · 430엔','https://www.tullys.co.jp/menu/drink/coffee/iced.html',430,'アイスコーヒー、ショートサイズ'],
 [[6],'아이스커피 S · 300엔','https://www.doutor.co.jp/dcs/menu/detail/20110912122047.html',300,'アイスコーヒー、Sサイズ']
],[
 [[7],'아이스 소이 라테 Short · 475엔부터','https://menu.starbucks.co.jp/4524785047402',475,'アイスのソイ ラテ、ショートサイズ'],
 [[], '두유 라테 · 취급 미확인','https://www.komeda.co.jp/menu/',null,null],
 [[], '아이스 소이 라테 Short · 530엔','https://www.tullys.co.jp/menu/drink/coffee/soymilk.html',530,'アイスのソイラテ、ショートサイズ'],
 [[], '아이스 두유 라테 S · 420엔','https://www.doutor.co.jp/dcs/menu/detail/2096.html',420,'アイス豆乳ラテ、Sサイズ']
]];
let byBrand;
function fact(b){
 byBrand??=new Map(Object.keys(labels).map((key,i)=>[key,i]));
 const n=byBrand.get(b);
 return menus[drink][n]||facts[n];
}
const knownDrink=(i,b)=>!!i||!!fact(b)[4];
const availableReasons=()=>[[0,1,2,3,4,5],[0,1,2,6],[0,7]][drink];
const askDecaf=()=>drink===2&&why[0].includes(7);
const orderText=b=>!fact(b)[4]?'':askDecaf()?fact(b)[4]+'はディカフェに変更できますか？ できればディカフェで一つお願いします。':fact(b)[4]+'を一つお願いします。';
function fit(i,b,asks=why[i],cap=budget){
 const [tags,,,price]=fact(b);
 return asks.filter(k=>!i&&!k?price&&price<=cap:tags.includes(k));
}
function explain(i,b,asks=why[i],cap=budget){
 const hits=fit(i,b,asks,cap);
 if(!knownDrink(i,b))return drinks[drink]+' 취급 미확인';
 const missed=asks.filter(n=>!hits.includes(n));
 const price=fact(b)[3];
 const texts=hits.map(k=>!i&&!k?(drink===2&&asks.includes(7)?'변경 전 가격 기준 예산 이내':'예산 이내'):reasons[i][k]);
 return (texts.length?'✓ '+texts.join(' · '):'')+
 (missed.length?(texts.length?' / ':'')+missed.map(k=>!i&&!k&&price?'예산 초과':reasons[i][k]+' 미확인').join(' · '):'');
}
function sources(b){
 const [,note,u,,,extra,more]=fact(b);
 return note+' · '+link(u,'공식 자료')+(extra?' '+link(extra,'추가 근거'):'')+(more?' '+link(more,'상품 정보'):'');
}
function anchorBrands(i){
 const counts=live?.ko.list[i].mentions||{};
 const defaults=[['메가커피','컴포즈커피','스타벅스','이디야','빽다방','투썸','더벤티','매머드익스프레스'],['CU','GS25','세븐일레븐','이마트24'],['다이소','미니소','다이소몰'],['올리브영','시코르','다이소']][i];
 return defaults.filter(n=>!live||counts[n]||profiles[i][n]);
}
function chooseTaste(start=0){
 const edited=new Set();const initialDrink=drink;let applied=false;const saved=why.map(a=>a.slice()),brands=origin.slice();let cap=budget,i=start;
 function display(){
  const asks=saved[i],options=anchorBrands(i);
  show('한국에서 어디를 자주 가세요?',
  '<div class="tasteTabs">'+['카페','편의점','생활잡화','뷰티'].map((x,n)=>btn('tab',n,x+(saved[n].length?' ✓':''),n===i)).join('')+'</div>'+
  '<div class="brands">'+options.map(b=>btn('origin',b,(savedHabit(i,b)?'★ ':'')+esc(b),brands[i]===b)).join('')+btn('origin','','여러 곳',!brands[i])+'</div>'+
  '<div class="reasonLead">'+esc(suggested(i,brands[i])[1])+' '+(suggested(i,brands[i])[2]?link(suggested(i,brands[i])[2],'브랜드 자료'):'')+'</div>'+
  '<h3>'+(brands[i]?esc(brands[i])+'에 가는 이유는요?':'어떤 점을 지키고 싶어요?')+'</h3>'+
  '<div class="checks">'+reasons[i].map((r,n)=>!i&&!availableReasons().includes(n)?'':'<label><input type="checkbox" data-why="'+n+'" '+(asks.includes(n)?'checked':'')+'>'+r+'</label>').join('')+'</div>'+
  '<div id="priceBox" '+(i||!asks.includes(0)?'hidden':'')+'><label>한 잔에 최대 <select id="budget">'+budgets.map(v=>'<option value="'+v+'" '+(cap===v?'selected':'')+'>'+v+'엔</option>').join('')+'</select></label></div>'+
  '<div id="preview"></div><div class="apply"><button id="clearTaste">이 항목 지우기</button><button id="applyTaste" class="solid">내 조건으로 역 찾기 →</button></div>'+
  '<small>추천 체크는 수정할 수 있어요. 적용하면 해당 업종의 체인 지정과 최다 언급 제한이 풀려요. 조건과 같은 체인 여부, 한일 AI 언급 비율을 함께 봅니다. 한국과 일본의 같은 업종을 비교하며, 매장별 취급 여부와 맛은 다를 수 있어요.</small>'+
  '<p class="quiet">'+link('https://www.genrank.com/ko-kr/q/'+kq[i],'출처: GenRank.com 한국')+' '+(live?.ko.list[i].week||'표본')+' · '+link('https://www.genrank.com/ja-jp/q/'+ids[i],'일본')+' '+(live?.ja.list[i].week||'표본')+'</p>');
  function preview(){
   const ordered=choices[i].map(c=>{
    const hits=fit(i,c.b,asks,cap);
    const near=plots.filter(p=>p.city===city&&p.opts.some(o=>o.b===c.b&&o.m<=limit*75)).length;
    return {...c,hits,near};
   }).sort((a,b)=>b.hits.length-a.hits.length||b.near-a.near);
   $('preview').innerHTML='<h3>'+city+'에서 '+limit+'분 안에 만나는 체인</h3>'+ordered.map(c=>'<div class="match"><b>'+labels[c.b]+'</b> <small>'+c.near+'개 역'+(live?' · AI '+c.v+'/'+live.ja.list[i].models:'')+'</small><strong>'+(asks.length?c.hits.length+' / '+asks.length+' 일치':'')+'</strong><div>'+explain(i,c.b,asks,cap)+'</div><small>'+sources(c.b)+'</small></div>').join('')+
    '<small>공식 자료 확인 2026.12.29 · '+(!i?''+drinks[drink]+' 소형 표시가 기준이에요. 용량과 지점 가격은 다릅니다.':'메뉴·온라인몰의 취급 범위를 기준으로 해요.')+' 확인된 조건 수가 같으면 해당 역이 많은 순이에요.</small>';
  }
  preview();
  $('modalBody').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{i=+b.dataset.tab;display()});
  $('modalBody').querySelectorAll('[data-origin]').forEach(b=>b.onclick=()=>{edited.add(i);brands[i]=b.dataset.origin;
   const row=savedHabit(i,brands[i]);
   if(row&&!i){drink=row.drink;cap=row.budget}
   saved[i]=row?row.tags.filter(n=>i||availableReasons().includes(n)):[...suggested(i,brands[i])[0]];display()});
  $('modalBody').querySelectorAll('[data-why]').forEach(b=>b.onchange=()=>{
   edited.add(i);const id=+b.dataset.why;if(b.checked)asks.push(id);else asks.splice(asks.indexOf(id),1);
   $('priceBox').hidden=!!i||!asks.includes(0);preview();
  });
  $('budget').onchange=()=>{edited.add(0);cap=+$('budget').value;preview()};
  $('clearTaste').onclick=()=>{edited.add(i);brands[i]='';saved[i]=[];display()};
  $('applyTaste').onclick=()=>{
   for(const k of edited){if((saved[k].length||brands[k])&&!f[k])f[k]=1;locks[k]=''}
   if(edited.size)topOnly=false;
   applied=true;beforeTry=null;activeHabit=i;why=saved;origin=brands;budget=cap;modal.close();render();
   document.querySelector('.mapbox').scrollIntoView({block:'nearest'});
  };
 }
 display();
 modal.addEventListener('close',()=>{if(!applied)drink=initialDrink},{once:true});
}
function tasteParams(){
 return {drink,w:why.map(v=>v.join('')).join('.'),o:origin.join('|'),b:budget};
}
function readTaste(q){
 drink=[1,2].includes(+q.get('drink'))?+q.get('drink'):0;
 const parts=(q.get('w')||'').split('.'),chosen=(q.get('o')||'').split('|');
 why=reasons.map((arr,i)=>arr.map((_,k)=>k).filter(k=>(i||availableReasons().includes(k))&&parts[i]?.includes(String(k))));
 origin=reasons.map((_,i)=>anchorBrands(i).includes(chosen[i])?chosen[i]:'');
 budget=budgets.includes(+q.get('b'))?+q.get('b'):350;
}

function coffeeTradeoff(){
 const s=current.stops[0],freq=f[0];
 if(!freq||!s||!why[0].length)return '';
 const price=fact(s.b)[3],yen=n=>n.toLocaleString('ko-KR')+'엔';
 const others=current.p.opts.filter(o=>!o.g&&o.b!==s.b&&o.m<=75*limit&&choices[0].some(c=>c.b===o.b)&&fact(o.b)[3]).sort((x,y)=>x.m-y.m);
 let detail='';
 const nearest=others[0],cheapest=others.sort((a,b)=>fact(a.b)[3]-fact(b.b)[3])[0];
 const alt=nearest?.m<s.m?nearest:cheapest;
 if(!price)return '<p>이 체인의 '+drinks[drink]+' 가격은 지점별 확인이 필요해요.</p>';
 if(alt){
  const d=alt.m-s.m,cost=(fact(alt.b)[3]-price)*freq;
  const line='주 '+freq+'회 기준 '+(d?Math.abs(d*freq).toLocaleString('ko-KR')+'m '+(d<0?'덜':'더')+' 걷고, ':'')+yen(Math.abs(cost))+(cost<0?' 절약':' 추가');
  detail='<p>'+link(fact(alt.b)[2],labels[alt.b])+'('+alt.m+'m)로 바꾸면 '+line+'</p><small>'+explain(0,alt.b)+'</small>';
 }
 return '<article class="cost"><b>한 주 커피값 '+yen(price*freq)+(s.b==='スターバックス'?'부터':'')+'</b> · '+yen(price)+' × '+freq+'잔'+detail+'<small>'+drinks[drink]+' 소형 표시가 · 지점과 용량에 따라 달라요. 이동은 역에서 편도 기준입니다.</small></article>';
}
