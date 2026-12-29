const aisleArt=[
 '<path d="M10 15h33v18Q43 48 27 48T10 33Z" fill="#fff6df"/><path d="M43 20h5a8 8 0 1 1-5 16M20 10q-5-4 0-8M31 10q-5-4 0-8M5 52h46"/><ellipse fill="#b65a30" cx="26" cy="16" rx="16" ry="4"/>',
 '<path d="M22 9Q28 0 35 9L53 40Q57 50 47 51H10Q0 50 5 40Z" fill="#fffdf3"/><path d="M20 33h17v18H20z" fill="#123e3b"/><circle cx="27" cy="21" r="5" fill="#ff7754"/>',
 '<path d="M7 20h44l-3 29H10Z" fill="#ffba6a"/><path d="M18 24V14a11 11 0 0 1 22 0v10M14 30h30M17 36h24M18 42h21"/>',
 '<rect x="19" y="4" width="19" height="13" rx="3" fill="#153b39"/><rect x="13" y="16" width="31" height="36" rx="8" fill="#ffc6ae"/><rect x="13" y="26" width="31" height="16" fill="white"/><path d="M22 34h13"/>'
,'<path d="M6 25h46Q49 45 29 48Q9 45 6 25Z" fill="#ffba77"/><path d="M13 25a16 14 0 0 1 32 0" fill="white"/><path d="m18 18 32-13M24 21l30-9M17 50h24"/>'
];
function aisle(i){return '<svg aria-hidden="true" viewBox="0 0 58 56" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round">'+aisleArt[i]+'</svg>'}
function front(i,s){
 const plan=!i&&weekPlan(current.p),bag=i?lastBag(i):null,row=i?shopRoutes(i,bag.qty,bag.cap)[0]:null;
 const brand=origin[i]||['내 카페','내 편의점','내 생활용품','내 뷰티숍'][i];
 const path=row?.r||{p:current.p,s};
 const candidate=row?.b||s?.b;
 const custom=bag?.custom?bag.qty.map((q,k)=>q?requests[i][k]+' '+q+units[i][k]:'').filter(Boolean).join(' + '):'';
 const title=custom|| (plan?plan.parts.map(r=>labels[r.s.b]+' '+r.n+'잔').join(' + '):row?['','참치마요와 치킨 한 팩','수세미 6개와 지퍼백 12장','화장솜 100장과 시트 30장'][i]:candidate?labels[candidate]:'매장 미확인');
 const total=plan?cash(plan.cost):row?cash(row.cost):s&&fact(s.b)[3]?cash(fact(s.b)[3])+(s.b==='スターバックス'?'부터':''):'가격 미확인';
 const note=plan?'한 잔 한도를 풀면 '+cash(plan.cap)+' 안에서 '+why[0].filter(k=>k).map(k=>reasons[0][k]).join(' · ')+' '+plan.hit+'잔':row?labels[row.b]+' · '+row.lines.reduce((a,l)=>a+l.n,0)+(i===1?'개 상품':'묶음')+' 기준'+(row.over?' · 예산 '+cash(row.cost-bag.cap)+' 초과':''):drinks[drink]+' · 소형 표시가';
 const meta=row&&!row.r?'도보 후보 미확인':esc(path.p.title)+'역'+(plan?' · 도보 '+limit+'분 내':path.s?' · '+path.s.m+'m'+(path.s.m>limit*75?' 한도 초과':''):'');
 $('instantTabs').innerHTML=[...shopNames,'식당'].map((t,k)=>btn('aisle',k,aisle(k)+t,k===i)).join('');
 const food=dinnerRows(current.p)[0];
 $('mealNear').textContent=food&&!food.tier?'식당 찾기 · '+food.dish[0]+' '+food.s.m+'m부터 ›':'근처 식당과 메뉴 찾기 ›';
 const picks=[...new Set([origin[i],...anchorBrands(i)].filter(Boolean))];
 $('pickBrand').innerHTML=(!origin[i]?'<option value="">단골 선택</option>':'')+picks.map(x=>'<option>'+esc(x)+'</option>').join('');
 const hits=s?evaluate(i,s).hits:0;
 const traits=why[i].map(k=>(s&&fit(i,s.b,[k],budget).length?'✓ ':'△ ')+(!i&&!k?budget+'엔 이내':reasons[i][k]));
 pocket.hero(i,s,brand,traits,hits);
 $('planDetails').hidden=true;
 $('planMeta').setAttribute('aria-expanded','false');
 $('planMeta').onclick=()=>{
  $('planDetails').hidden=!$('planDetails').hidden;
  $('planMeta').setAttribute('aria-expanded',String(!$('planDetails').hidden));
 };
 $('slipTitle').textContent=title;
 $('slipMeta').innerHTML=esc(city)+'　/　'+meta;
 $('slipTotal').textContent=total;
 $('slipNote').textContent=note;
 $('slipBrand').textContent=row?(bag.custom?'저장한 장보기':'장보기 예시'):(plan?'한 주 예시 · '+plan.qty+'잔':'한 잔');
 $('slipAction').textContent=plan?'한 주 조합 보기 →':row?['','한 끼 계산하기 →','묶음 비교하기 →','뷰티 장바구니 →'][i]:'내 조건 바꾸기 →';
 $('slipAction').onclick=()=>plan?$('mix').click():row?shopSheet(i):goPrefs();
 $('shopOpen').hidden=!i;
 $('shopOpen').textContent=['','인원별 한 끼 예산 계산','필요한 수량으로 묶음 비교','화장솜과 클렌징 제품 비교'][i]+' ›';
 $('shopOpen').onclick=()=>shopSheet(i);
}
function goPrefs(){document.querySelector('.compose').scrollIntoView({block:'start'});$('taste').focus({preventScroll:true})}
function startFront(){
 const navMore=$('navMore');
 const navOpen=open=>{navMore.setAttribute('aria-expanded',String(open));$('extraNav').classList.toggle('navOpen',open)};
 navMore.onclick=()=>navOpen(navMore.getAttribute('aria-expanded')!=='true');
 document.addEventListener('click',e=>{if(!navMore.contains(e.target))navOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navMore.getAttribute('aria-expanded')==='true'){navOpen(false);navMore.focus()}});
 $('pairStart').onclick=openPair;
 $('mealNear').onclick=openDinner;
 $('tailor').onclick=goPrefs;
 $('pickBrand').onchange=e=>{if(e.target.value){beforeTry=null;quickProfile(activeHabit,e.target.value);remember()}};
 $('instantTabs').onclick=e=>{
  const b=e.target.closest('[data-aisle]');if(!b)return;
  if(b.dataset.aisle==='4')return openDinner();
  activeHabit=+b.dataset.aisle;pinResult();remember();
  $('instantTabs').querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
}
