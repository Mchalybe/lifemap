// One size per chain, one visit per serving. Enumerate all unordered splits (at most 7 cups).
function weekPlan(p){
 const qty=f[0],tags=why[0].filter(k=>k!==0);
 if(!qty||qty<2||!tags.length||!why[0].includes(0)||locks[0]||askDecaf())return null;
 const cap=qty*budget;
 const opts=p.opts.filter(s=>!s.g&&s.m<=limit*75&&knownDrink(0,s.b)&&fact(s.b)[3]&&choices[0].some(c=>c.b===s.b&&(!live||!topOnly||c.v===choices[0][0].v)));
 const rows=opts.map(s=>({s,cost:fact(s.b)[3],hit:fit(0,s.b,tags).length===tags.length,ai:numbers(0,s.b).n}));
 if(!rows.some(r=>r.hit&&r.cost>budget)||!rows.some(r=>r.cost<budget)||rows.some(r=>r.hit&&r.cost<=budget))return null;
 let best=null;
 const visit=(index,left,cost,hit,ai,metres,parts)=>{
  if(cost>cap)return;
  if(!left){
   if(!hit)return;
   const result={cost,hit,ai,metres,parts,cap,qty};
   if(!best||hit>best.hit||hit===best.hit&&(ai>best.ai||ai===best.ai&&(metres<best.metres||metres===best.metres&&cost<best.cost)))best=result;
   return;
  }
  if(index>=rows.length)return;
  const row=rows[index];
  for(let n=0;n<=left;n++)visit(index+1,left-n,cost+n*row.cost,hit+n*row.hit,ai+n*row.ai,metres+n*row.s.m,n?[...parts,{...row,n}]:parts);
 };
 visit(0,qty,0,0,0,0,[]);
 return best;
}
function weekText(plan){
 return plan.parts.map(r=>labels[r.s.b]+' '+r.n+'잔').join(' + ')+' · '+plan.cost.toLocaleString('ko-KR')+'엔';
}
function weekNote(){
 const plan=weekPlan(current.p);
 return plan?'주간 예산 대안 · '+drinks[drink]+' · '+weekText(plan)+' (소형 표시가 기준, 한 잔 한도 초과 포함)\n'+plan.parts.map(r=>labels[r.s.b]+' '+r.s.m+'m '+orderText(r.s.b)+' '+walk(current.p,r.s)).join('\n'):'';
}
function weekly(i){
 const plan=!i&&weekPlan(current.p);
 const box=$('weekly');box.hidden=!plan;
 if(!plan)return;
 const yen=n=>n.toLocaleString('ko-KR')+'엔';
 box.innerHTML='<div><strong>주 '+yen(plan.cap)+' 안에서 취향까지 '+plan.hit+'잔</strong><small>'+weekText(plan)+' · 표시가 기준</small></div><button id="mix">조합 보기 ›</button>';
 $('mix').onclick=()=>{
  const cups=plan.parts.map(r=>'<div class="batch">'+Array.from({length:r.n},()=>icon(drink)).join('')+'</div>').join('');
  show('한 주 예산으로 나눠 마시면','<div class="brew"><p>'+esc(current.p.title)+'역 · '+drinks[drink]+' · 주 '+plan.qty+'잔</p><div class="cupLine">'+cups+'</div><h3>'+yen(plan.cost)+' <small>/ '+yen(plan.cap)+'</small></h3><p>한 잔 한도를 풀면 '+why[0].filter(k=>k).map(k=>reasons[0][k]).join(' · ')+'까지 확인된 커피를 '+plan.hit+'잔 마실 수 있어요. 표시가로 계산하면 '+yen(plan.cap-plan.cost)+'이 남아요.</p>'+
  plan.parts.map((r,k)=>'<section><b>'+labels[r.s.b]+' · '+r.s.m+'m</b><strong>'+yen(r.cost)+' × '+r.n+'잔</strong><p>'+explain(0,r.s.b)+'</p><p>'+link(fact(r.s.b)[2],'공식 메뉴')+'　'+link(walk(current.p,r.s),'길찾기')+'　<button data-orderpart="'+k+'">주문표 ›</button></p>'+measurement(0,r.s.b)+'</section>').join('')+
  '<p>주간 편도 합계 '+plan.metres.toLocaleString('ko-KR')+'m · 기본 설정과 역 순위는 바뀌지 않아요.</p><small>도보 한도 안에서 취향이 모두 맞는 잔 수를 최대화합니다. 동점이면 잔별 AI 언급 수의 합, 짧은 거리, 낮은 금액 순으로 골라요. 지점별 가격과 용량이 달라 실제 합계는 달라질 수 있어요.</small><button class="solid" id="saveWeek">주간 조합 저장 ↓</button></div>');
  $('saveWeek').onclick=()=>download(current.p.title+'-coffee.txt',current.p.title+'역 · '+weekNote()+'\n출처: GenRank.com '+(live?.ja.run||'표본')+' '+genQuestion('ja',0)+' '+questionURL('ja',0)+'\n© OpenStreetMap contributors');
  for(const button of $('modalBody').querySelectorAll('[data-orderpart]'))button.onclick=()=>showOrder(0,plan.parts[+button.dataset.orderpart].s);
 };
}
