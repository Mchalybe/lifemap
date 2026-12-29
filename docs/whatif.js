function nextOption(i,s){
 const asks=why[i];
 if(!s||!f[i]||!asks.length||locks[i]||topOnly)return '';
 const p=current.p,available=p.opts.filter(o=>o.g===i&&choices[i].some(c=>c.b===o.b));
 const targets=[];
 for(const o of available){
  const price=fact(o.b)[3];
  const cap=!i&&asks.includes(0)&&price?Math.max(budget,price):budget;
  const mins=[3,5,8,10,15].find(v=>v>=limit&&o.m<=75*v);
  if(!knownDrink(i,o.b)||!mins||fit(i,o.b,asks,cap).length!==asks.length)continue;
  if(mins===limit&&cap===budget)continue;
  targets.push({o,cap,mins});
 }
 if(s.m<=limit*75&&evaluate(i,s).full)return '';
 const next=targets.sort((a,b)=>Number(a.cap>budget)+Number(a.mins>limit)-Number(b.cap>budget)-Number(b.mins>limit)||a.cap-b.cap||a.mins-b.mins||a.o.m-b.o.m)[0];
 if(!next)return '<div class="nextNote">이 역에서는 모든 조건을 채우는 대안을 찾지 못했어요. 다른 역이나 조건을 살펴보세요.</div>';
 const {o,cap,mins}=next;
 const changes=[cap>budget?'예산을 '+cap+'엔으로':'',mins>limit?'도보를 '+mins+'분으로':''].filter(Boolean).join(', ');
 const priceNote=cap>budget?'한 잔 예산 +'+(cap-budget)+'엔 · ':'';
 return '<div class="nextNote"><b>'+changes+' 바꾸면?</b> '+labels[o.b]+'에서 모든 선택 조건을 충족해요. <small>'+priceNote+o.m+'m · '+link(fact(o.b)[2],'공식 안내')+'</small><button data-try="'+i+'" data-cap="'+cap+'" data-mins="'+mins+'">적용해 보기 →</button></div>';
}
let beforeTry=null;
function tryCondition(b){
 if(b.hasAttribute('data-undo')){
  if(beforeTry){budget=beforeTry.budget;limit=beforeTry.limit;selected=beforeTry.selected;beforeTry=null;render()}
  return;
 }
 beforeTry={budget,limit,selected};selected=current.p.title;budget=+b.dataset.cap;limit=+b.dataset.mins;render();
}
function evidenceDifference(){
 if(!live||!sum())return '';
 const citiesHere=plots.filter(p=>p.city===city);
 const exact=citiesHere.filter(p=>{
  const r=score(p,false);
  return r.kept===sum()&&r.supported===sum();
 }).length;
 const relaxed=citiesHere.filter(p=>score(p,false).kept===sum()).length;
 const filtering=topOnly?'최다 언급 제한을 풀었을 때 · ':'';
 return '<div class="cityFinding"><b>'+filtering+city+' '+citiesHere.length+'개 역 비교</b><p>취향과 시간을 모두 지키는 역은 '+relaxed+'곳, AI 언급 기준까지 충족하는 역은 '+exact+'곳이에요.</p><button data-explain="true">언급 수와 측정 주 확인 ›</button></div>';
}
