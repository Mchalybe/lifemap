/* Evaluate both people separately. A weak fit cannot be hidden by a high average. */
function pairRows(i,people,scope){
 const rows=[];
 for(const p of scope)for(const s of p.opts){
  if(s.g!==i||!choices[i].some(c=>c.b===s.b)||!knownDrink(i,s.b))continue;
  const scores=people.map(v=>{
   const hits=fit(i,s.b,v.tags,v.cap);
   return {hits,ratio:hits.length/v.tags.length,over:!i&&v.tags.includes(0)&&!hits.includes(0)};
  });
  const shares=scores.map(x=>x.ratio);
  rows.push({p,s,scores,near:s.m<=limit*75,over:scores.some(x=>x.over),floor:Math.min(...shares),sum:shares[0]+shares[1],signal:numbers(i,s.b).n});
 }
 return rows.sort((a,b)=>b.near-a.near||a.over-b.over||b.floor-a.floor||b.sum-a.sum||b.signal-a.signal||a.s.m-b.s.m);
}
function openPair(){
 const i=activeHabit,here=current.p,brands=anchorBrands(i);
 const other=brands.find(b=>b!==origin[i]&&suggested(i,b)[0].some(k=>!why[i].includes(k)))||brands.find(b=>b!==origin[i]);
 const people=[{name:origin[i]||brands[0],tags:[...why[i]],cap:budget},{name:other,tags:[...suggested(i,other)[0]],cap:budget}];
 const traits=i?reasons[i].map((_,k)=>k):availableReasons();
 show('둘이 갈 곳 찾기','<section id="pair"><p>'+esc(city)+' · '+esc(i?shopNames[i]:drinks[drink])+' · 편도 '+limit+'분 기준</p><div id="duet"></div><div id="duoScope">'+btn('scope',0,esc(here.title)+'역',true)+btn('scope',1,esc(city)+' 전체',false)+'</div><div id="duoResult" aria-live="polite"></div></section>');
 let wide=false,editing=false;
 $('duet').insertAdjacentHTML('afterend','<button id="pairEdit" aria-expanded="false">두 사람의 조건 편집 ＋</button>');
 $('pairEdit').onclick=()=>{editing=!editing;$('pairEdit').setAttribute('aria-expanded',String(editing));$('pairEdit').textContent=editing?'조건 접기 －':'두 사람의 조건 편집 ＋';editor()};
 function editor(){
  $('duet').classList.toggle('editing',editing);
  $('duet').innerHTML=people.map((v,j)=>'<section><label>'+(j?'동행':'나')+'<select aria-label="'+(j?'동행':'내')+' 한국 단골" data-person="'+j+'">'+brands.map(b=>'<option '+(v.name===b?'selected':'')+'>'+esc(b)+'</option>').join('')+'</select></label><div>'+(editing?traits:v.tags).map(k=>btn('duotag',j+'-'+k,(v.tags.includes(k)?'✓ ':'')+esc(reasons[i][k]),v.tags.includes(k))).join('')+(!v.tags.length?'<small>조건을 골라 주세요</small>':'')+'</div>'+(!i&&v.tags.includes(0)?'<label>한 잔 한도<select data-paircap="'+j+'">'+budgets.map(c=>'<option value="'+c+'" '+(+c===v.cap?'selected':'')+'>'+c+'엔</option>').join('')+'</select></label>':'')+'</section>').join('');
 }
 function draw(){
  const out=$('duoResult');
  if(people.some(v=>!v.tags.length)){out.textContent='두 사람 모두 중요한 조건을 하나 이상 골라 주세요.';return}
  const rows=pairRows(i,people,wide?plots.filter(p=>p.city===city):[here]);
  if(!rows.length){out.textContent=wide?'이 지역에 비교할 지점 정보가 없어요. 다른 도시를 선택해 보세요.':'이 역에는 비교할 지점이 없어요. 도시 전체를 눌러 보세요.';return}
  const seen=new Set(),picks=[];
  for(const row of rows){
   if(seen.has(row.s.b))continue;
   seen.add(row.s.b);picks.push(row);
   if(picks.length===3)break;
  }
  const r=rows[0],bestAI=rows.filter(x=>x.near).sort((a,b)=>b.signal-a.signal||a.s.m-b.s.m)[0];
  const status=!r.near?'도보 한도 밖의 대안':r.over?'가격 조건 미충족':r.floor===1?'둘 다 모든 조건 일치':r.floor===0?'한쪽 조건이 맞지 않아요':'일부 조건만 맞아요';
  const diff=bestAI&&bestAI.signal>r.signal&&bestAI.s.b!==r.s.b?'<p>AI 언급이 더 많은 '+esc(labels[bestAI.s.b])+'의 두 사람 일치 수는 '+bestAI.scores.map((x,j)=>x.hits.length+'/'+people[j].tags.length).join(' · ')+'예요.</p>':'';
  out.innerHTML='<p id="duoStatus">'+status+'</p>'+picks.map(({p,s,scores,near,signal},k)=>{
   const heading=labels[s.b]+' · '+p.title+'역';
   return '<article><h3>'+esc(heading)+'</h3><small>'+s.m+'m · 약 '+Math.ceil(s.m/75)+'분'+(near?'':' · 도보 초과')+(!i?' · 한 잔 '+(fact(s.b)[3]?cash(fact(s.b)[3])+'부터':'가격 미확인'):'')+'</small>'+
   scores.map(({hits},j)=>'<div class="pairMeter"><b>'+(j?'동행':'나')+' '+hits.length+'/'+people[j].tags.length+'</b><span>'+people[j].tags.map(t=>(hits.includes(t)?'✓ ':'△ ')+esc(!i&&!t?people[j].cap+'엔 이내':reasons[i][t])).join(' · ')+'</span></div>').join('')+
   (live?'<small>'+link(questionURL('ja',i),'GenRank.com')+' · AI '+signal+'/'+live.ja.list[i].models+' · '+esc(live.ja.list[i].week)+'</small>':'')+
   (!k?diff:'')+'<div class="duoLinks"><button data-pairmap="'+k+'">지도에서 보기</button>'+link(pano(s.ll),'거리뷰')+link(walk(p,s),'길찾기')+'</div></article>';
  }).join('')+'<small>✓ 확인한 조건　△ 미충족 또는 자료 부족<br>도보 한도, 가격 조건, 둘 중 낮은 일치율, 일치율 합계, 일본 AI 언급 수, 거리순으로 체인별 한 곳을 골라요. 단골 예시는 바꿀 수 있어요. 기존 개인 설정은 유지돼요.</small>';
  out.onclick=e=>{
   const button=e.target.closest('[data-pairmap]');if(!button)return;
   const {p,s}=picks[+button.dataset.pairmap];
   modal.close();atlas.meal(p,s,labels[s.b],()=>{if($('stage').classList.contains('full'))$('expand').click();showPairAgain()},true);
  };
 }
 const root=$('pair');
 function showPairAgain(){show('둘이 갈 곳 찾기','');$('modalBody').append(root);$('duoResult').scrollIntoView({block:'nearest'})}
 $('duet').onchange=e=>{
  const d=e.target.dataset;
  if('person'in d){const v=people[d.person];v.name=e.target.value;v.tags=[...suggested(i,v.name)[0]];editor();$('duet').querySelector('[data-person="'+d.person+'"]').focus({preventScroll:true})}
  if('paircap'in d)people[d.paircap].cap=+e.target.value;
  draw();
 };
 $('duet').onclick=e=>{
  const b=e.target.closest('[data-duotag]');if(!b)return;
  const [j,k]=b.dataset.duotag.split('-').map(Number),v=people[j];
  if(!editing)$('pairEdit').click();
  v.tags=v.tags.includes(k)?v.tags.filter(t=>t!==k):[...v.tags,k];editor();draw();
  $('duet').querySelector('[data-duotag="'+b.dataset.duotag+'"]').focus({preventScroll:true});
 };
 $('duoScope').onclick=e=>{const b=e.target.closest('[data-scope]');if(!b)return;wide=!!+b.dataset.scope;for(const x of $('duoScope').children)x.setAttribute('aria-pressed',x===b);draw()};
 editor();draw();
}
