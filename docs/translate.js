/* Product comparisons are independent of the count of answering AI models. */
const profiles=[
 {'컴포즈커피':[[0],'가격을 먼저 비교하는 예시예요. 평소 마시는 음료와 예산으로 바꿔 보세요.',''],
 '더벤티':[[0],'합리적인 가격에 마시는 경우예요. 대용량 여부는 비교하지 않아요.','https://www.theventi.co.kr/new2022/fran/assets/download/information.pdf'],
 '투썸':[[4],'아로마노트의 부드러운 바디감을 좋아하는 경우예요. 두유 라테에서는 디카페인 변경을 비교해요.','https://mcdn.twosome.co.kr/upload/home/contents/brandBook.pdf'],
 '매머드익스프레스':[[0],'가성비를 내세운 브랜드예요. 한 잔 가격을 먼저 맞춰요.','https://www.mmthcoffee.com/sub/brand.html'],
 '메가커피':[[0,2],'합리적 가격과 아라비카 원두를 제시해요. 대용량에 대응하는 일본 메뉴의 용량은 확인이 더 필요해요.','https://www.mega-mgccoffee.com/about/brand/'],
 '스타벅스':[[2],'아라비카 원두를 사용해요. 같은 체인도 나라에 따라 메뉴와 가격이 달라요.','https://www.starbucks.co.kr/coffee/story.do'],
 '빽다방':[[0],'합리적인 가격을 내세워요. 아래에서 일본에서 쓸 예산을 조절하세요.','https://paikdabang.com/'],
 '이디야':[[4],'공식 원두 목록에 부드러운 풍미의 블렌드가 있어요. 즐기는 메뉴에 맞게 바꾸세요.','https://www.ediya.com/contents/whole_bean.html']},
 {'세븐일레븐':[[1,3],'주먹밥과 디저트를 함께 사는 예시예요.',''],'CU':[[0],'도시락을 한 끼로 고르는 경우를 먼저 넣었어요.','https://cu.bgfretail.com/product/product.do'],
 'GS25':[[0,4],'도시락과 매장 커피를 함께 사는 경우예요.','https://gs25.gsretail.com/gscvs/ko/about-gs25/history?uiel=Desktop'],
 '이마트24':[[0,1],'도시락과 삼각김밥을 함께 비교해요.','https://emart24.co.kr/press/904']},
 {'미니소':[[0,3],'정리함과 문구를 찾는 예시예요.',''],'다이소몰':[[1,3],'주방용품과 문구를 함께 찾는 예시예요.',''],'다이소':[[0,1],'수납과 주방용품을 사는 예시예요. 일본 매장의 개별 재고는 달라요.','']},
 {'시코르':[[0],'화장품을 둘러보는 경우예요.',''],'다이소':[[0,1],'화장품과 생활용품을 함께 찾는 예시예요.',''],'올리브영':[[0,3],'화장품과 자체 브랜드를 기준으로 찾아요. 특정 제품을 판매한다는 뜻은 아니에요.','https://corp.oliveyoung.com/ko/business/brand/boh']}
];
function suggested(i,name){
 const entry=profiles[i][name];
 if(entry){
  if(i||!drink)return entry;
  const tags=entry[0].filter(k=>availableReasons().includes(k));
  if(name==='투썸'&&drink===2)tags.push(7);
  if(['이디야','투썸'].includes(name)&&drink===1)tags.push(6);
  return [tags,'이 음료에서 비교할 수 있는 조건만 제안해요. 직접 수정할 수 있어요.',entry[2]];
 }
 return [[],name?'한국 질문에서 언급된 브랜드예요. 이용하는 이유를 직접 골라 주세요.':'내가 중요하게 여기는 조건을 직접 고르세요.',''];
}
const questionURL=(lang,i)=>'https://www.genrank.com/'+(lang==='ko'?'ko-kr/q/'+kq[i]:'ja-jp/q/'+ids[i]);
function numbers(i,b,home=origin[i]){
 const ja=live?.ja.list[i],ko=live?.ko.list[i];
 const n=choices[i].find(c=>c.b===b)?.v||0;
 const base=Number(ko?.mentions[home])||0;
 const share=n/(ja?.models||1);
 return {n,base,share,threshold:base?base/ko.models:1,met:!!live&&share>=(base?base/ko.models:1)};
}
function evaluate(i,s,asks=why[i],home=origin[i],cap=budget){
 const hits=fit(i,s.b,asks,cap).length;
 const budgetMiss=i===0&&asks.includes(0)&&!fit(0,s.b,[0],cap).length;
 const same=!!home&&labels[s.b]===home;
 const signal=numbers(i,s.b,home);
 return {hits,budgetMiss,same,full:knownDrink(i,s.b)&&hits===asks.length,signal};
}
function orderStores(i,x,y,mins=limit){
 const a=evaluate(i,x),b=evaluate(i,y);
 return Number(y.m<=75*mins)-Number(x.m<=75*mins)
  ||Number(knownDrink(i,y.b))-Number(knownDrink(i,x.b))
  ||Number(a.budgetMiss)-Number(b.budgetMiss)
  ||b.hits-a.hits
  ||Number(b.same)-Number(a.same)
  ||Number(b.signal.met)-Number(a.signal.met)
  ||(!a.signal.met?b.signal.share-a.signal.share:0)
  ||x.m-y.m;
}
function score(p,only=topOnly,mins=limit){
 let count=0,total=0,matched=0,kept=0,supported=0;
 const stops=choices.map((a,i)=>{
  const allow=locks[i]?[locks[i]]:only&&live?a.filter(v=>v.v===a[0].v).map(v=>v.b):a.map(v=>v.b);
  const s=p.opts.filter(o=>o.g===i&&allow.includes(o.b)).sort((x,y)=>orderStores(i,x,y,mins))[0];
  if(s&&s.m<=75*mins){
    const r=evaluate(i,s);
    count+=f[i];total+=s.m*f[i];matched+=f[i]*r.hits;
    if(r.full){kept+=f[i];if(r.signal.met)supported+=f[i]}
  }
  return s;
 });
 return {p,stops,count,total,matched,kept,supported};
}
function rankPlaces(a,b){return b.kept-a.kept||b.count-a.count||b.matched-a.matched||b.supported-a.supported||a.total-b.total}
function measurement(i,b){
 if(!live)return '<small>측정 자료 없음 · 보행 거리와 확인된 메뉴로만 비교</small>';
 const r=numbers(i,b),home=origin[i],k=live.ko.list[i],j=live.ja.list[i];
 return '<small class="counts">출처: GenRank.com　'+
 (r.base?esc(home)+' '+r.base+'/'+k.models+' · '+link(questionURL('ko',i),genQuestion('ko',i))+' <time>'+esc(k.week)+'</time> → ':'')+
 esc(labels[b])+' '+r.n+'/'+j.models+' · '+link(questionURL('ja',i),genQuestion('ja',i))+' <time>'+esc(j.week)+'</time></small>'+
 (home&&!r.base?'<small>'+esc(home)+' 언급 미확인 · '+link(questionURL('ko',i),genQuestion('ko',i))+' <time>'+esc(k.week)+'</time></small>':'');
}
function compareAI(r){
 if(!live||!sum())return '';
 const p=r.p,strict=score(p,true),open=score(p,false);
 const deltas=[];
 for(let i=0;i<4;i++){
  const s=open.stops[i],t=strict.stops[i];
  if(!f[i]||!s||s.m>limit*75||s.b===t?.b||locks[i])continue;
  const a=numbers(i,s.b),n=live.ja.list[i].models;
  const start=t?labels[t.b]+' '+t.m+'m':'1,400m 내 최다 언급 후보 미확인';
  let msg=!t||t.m>limit*75?'주 '+f[i]+'회가 도보 범위에 들어와요.':
   t.m>s.m?'일주일에 '+((t.m-s.m)*f[i]).toLocaleString()+'m 덜 걸어요.':
   '선택한 조건이 '+fit(i,t.b).length+'개에서 '+fit(i,s.b).length+'개로 늘어요.';
  if(t&&t.m<=limit*75&&t.m<=s.m&&fit(i,s.b).length<=fit(i,t.b).length)msg='내 단골 또는 예산을 우선한 결과예요.';
  deltas.push({i,s,text:start+' → '+labels[s.b]+' '+s.m+'m',msg,n:a.n+'/'+n,priority:(!t||t.m>limit*75?100000:0)+Math.abs((t?.m||0)-s.m)*f[i]});
 }
 const d=deltas.sort((a,b)=>b.priority-a.priority)[0];
 if(!d)return '';
 return '<div class="discovery"><b>최다 언급 체인만 고집하지 않으면 '+d.msg+'</b><p>'+d.text+'</p>'+measurement(d.i,d.s.b)+'</div>';
}
function sourceNote(){
 return '<p>한국과 일본 질문별로 해당 브랜드를 언급한 AI 수를 정상 응답 AI 수로 나눠요. 같은 모델은 표기당 한 번 세고 별칭은 최대 단일 표기 수를 써요.</p><p>일본 후보의 언급 비율이 한국 단골 이상이면 기준 충족으로 봅니다. 단골을 지정하지 않으면 전원 언급이 기준이에요. 질문과 참여 모델이 달라 직접적인 품질 비교는 할 수 없어요.</p><p>도보 한도 안에서 커피 예산, 일치하는 조건 수, 같은 체인, 언급 기준 충족 여부 순으로 봐요. 기준 미달끼리는 높은 언급 비율을 우선하고 나머지 동점은 가까운 매장을 골라요. 언급 수는 맛이나 품질을 설명하지 않아요.</p>';
}

function decisionTrace(i,selectedStore){
 if(!live)return '';
 const row=live.ja.list[i],m=choices[i][0]?.v;
 const options=current.p.opts.filter(o=>o.g===i&&choices[i].some(c=>c.b===o.b));
 const lead=options.filter(o=>numbers(i,o.b).n===m).sort((a,b)=>a.m-b.m)[0];
 const s=selectedStore,match=evaluate(i,s),ref=lead&&evaluate(i,lead);
 const reason=locks[i]?'직접 지정한 체인이에요.':topOnly?'최다 언급 체인으로 제한했어요.':
 !lead?'최다 언급 체인은 역 주변 표본에서 찾지 못했어요.':
 lead.b===s.b?'최다 언급 체인이 이번 선택과 같아요.':
 lead.m>limit*75&&s.m<=limit*75?'최다 언급 후보는 도보 한도를 넘어요.':
 ref.budgetMiss&&!match.budgetMiss?'한 잔 예산을 우선했어요.':
 match.hits>ref.hits?'취향 조건이 '+(match.hits-ref.hits)+'개 더 맞아요.':
 match.same&&!ref.same?'한국에서도 다니던 체인이에요.':
 s.m<lead.m?'역에서 '+(lead.m-s.m)+'m 더 가까워요.':'메뉴 확인 여부와 취향, AI 언급 기준을 함께 적용했어요.';
 return '<details class="proofPanel"><summary>왜 '+esc(labels[s.b])+'일까요?</summary><p>'+reason+'</p>'+
 (lead&&s.b!==lead.b?'<p>최다 언급 중 최단 거리 · '+esc(labels[lead.b])+' '+m+'/'+row.models+' · '+lead.m+'m<br>내 후보 · '+esc(labels[s.b])+' '+match.signal.n+'/'+row.models+' · '+s.m+'m</p>':'')+
 '<small>'+originLinks(i)+'</small><small>AI 언급 수는 질문별 정상 응답 기준이며 매장 평점과 달라요.</small></details>';
}
