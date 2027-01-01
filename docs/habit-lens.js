// A station is counted once. Compare the same walk budget before and after
// relaxing conditions. Different shops may serve the two scenarios.
function lensCompare(area,chains,mins,accept,priority){
 const all=[],extra=[],unmatched=[];
 const top=Math.max(...chains.map(c=>c.v));
 const weights=new Map(chains.map(c=>[c.b,c.v]));
 const rank=(a,b)=>a.m-b.m||weights.get(b.b)-weights.get(a.b);
 for(const p of area){
  const near=p.opts.filter(s=>weights.has(s.b)&&s.m<=mins*75).sort(rank);
  const full=near.filter(accept),focus=near.filter(priority);
  const matches=full.length?full:focus;
  if(!matches.length){unmatched.push(p);continue}
  const s=matches[0],v=weights.get(s.b);
  (full.length?all:extra).push({p,s,v,missed:!focus.some(o=>weights.get(o.b)===top)});
 }
 for(const rows of [all,extra])rows.sort((a,b)=>a.s.m-b.s.m||b.v-a.v);
 return {all,extra,unmatched};
}

function renderLens(i){
 const panel=$('habitLens'),example=why[i].length<2;
 const defaults=i?[[0,2],[1,5],[0,2],[0,1]][i]:availableReasons();
 const asks=example?[...new Set([...why[i],...defaults])].slice(0,2):why[i];
 panel.hidden=true;
 if(!live||asks.length<2||!choices[i].length)return;
 const area=plots.filter(p=>p.city===city);
 if(!area.length)return;
 const label=k=>!i&&!k?budget+'엔 이내':reasons[i][k];
 const match=keys=>s=>s.g===i&&evaluate(i,s,keys).full;
 const scenarios=asks.map(k=>({k,...lensCompare(area,choices[i],limit,match(asks),match([k]))}));
 const best=scenarios.reduce((a,b)=>a.extra.length>=b.extra.length?a:b);

 const title=example?'예시 · '+names[i]:(origin[i]||names[i]);
 panel.hidden=false;
 panel.innerHTML='<div class="lensHead"><span>'+esc(city)+' '+area.length+'개 역 · 도보 '+limit+'분</span><span>'+esc(title)+'</span></div>'+
  '<h2>딱 하나만 고른다면?</h2><p class="lensHint">'+(example?'예시 조건 중 하나를 눌러 보세요.':'내 취향 중 꼭 지킬 조건을 눌러 보세요.')+'</p><div class="lensKeys" role="group" aria-label="꼭 지킬 조건">'+
  scenarios.map(({k},n)=>btn('lenskey',n,esc(label(k)),false)).join('')+'</div>'+
  '<div id="lensOutcome" aria-live="polite"></div><button type="button" id="lensList"></button>';
 function inspect(scenario){
  const {k,all,extra}=scenario;
  const rows=[...extra,...all];
  const missed=rows.filter(x=>x.missed);
  const caption=extra.length?'조건 '+asks.length+'개를 다 고를 때보다 <b>'+extra.length+'곳</b> 더 갈 수 있어요.':
   all.length?'다른 조건까지 모두 지켜도 같은 '+all.length+'개 역을 이용할 수 있어요.':'이 조건이 확인된 매장이 없어요. 다른 조건을 골라 보세요.';
  const summary=missed.length?'AI 최다 언급 체인만 보면 '+missed.length+'개 역을 놓쳐요.':'지도에 연결한 AI 언급 체인으로 비교했어요.';
  const count=rows.length;
  panel.querySelectorAll('[data-lenskey]').forEach(b=>b.setAttribute('aria-pressed',String(scenarios[+b.dataset.lenskey]===scenario)));
  const rail='<div class="lensRail" aria-hidden="true" style="--slots:'+area.length+'">'+
    [all.length,extra.length,area.length-count].map(n=>'<i style="flex:'+n+'"></i>').join('')+'</div>';
  $('lensOutcome').innerHTML='<div class="lensCount"><strong>'+all.length+' → '+count+'개 역</strong><small>전체 조건 → '+esc(label(k))+'만</small></div>'+
    rail+'<p>'+caption+'</p><small>'+summary+'</small><small>'+link(questionURL('ja',i),'출처: GenRank.com · '+genQuestion('ja',i))+' · '+esc(live.ja.list[i].week)+' 측정 주</small>';
  const open=$('lensList');
  open.textContent=count?(extra.length?'새로 갈 수 있는 역 보기':'조건에 맞는 역 보기')+' →':'취향 바꾸기 →';
  open.onclick=()=>{
   if(!count){goPrefs();return}
   function list(){
    const renderRows=(xs,offset)=>xs.map(({p,s,v,missed},n)=>{
     const missing=asks.filter(key=>!fit(i,s.b,[key]).length).map(label);
     return '<article><button data-lensroute="'+(offset+n)+'"><strong>'+esc(p.title)+'역 · '+esc(labels[s.b])+'</strong><b>'+s.m+'m ↗</b></button>'+
      '<span>AI 언급 '+v+'/'+live.ja.list[i].models+(missed?' · 최다 언급 밖':'')+'</span>'+
      '<span>'+(missing.length?'조건 차이 또는 미확인 · '+esc(missing.join(', ')):'선택한 조건 모두 일치')+'</span>'+
      '<small>'+link(fact(s.b)[2],'브랜드 안내')+'</small></article>';
    }).join('');
    show((example?'예시 · ':'')+esc(label(k))+'만 지킨다면','<div id="lensSheet"><p>'+esc(city)+' · 역 대표점에서 도보 '+limit+'분 이내<br>'+esc(summary)+'</p><small>'+originLinks(i)+'</small>'+
     '<details><summary>어떻게 비교했나요?</summary>한 매장에서 '+esc(asks.map(label).join(', '))+' 조건을 모두 충족한 역과, '+esc(label(k))+'만 충족해도 되는 역을 비교했어요. 각 역은 한 번씩 세며 같은 매장이 여러 역에 나올 수 있어요. 기존 설정을 바꾸지 않고 체인 고정과 최다 언급 제한을 풀어 비교합니다. 공동 최다 언급을 포함하고, AI 언급은 품질을 뜻하지 않아요. 도보 시간은 분당 75m로 예상하며 지점별 취급과 재고는 다를 수 있어요.</details>'+
     (extra.length?'<h3>새로 갈 수 있는 역 '+extra.length+'곳</h3>'+renderRows(extra,0):'')+
     (all.length?'<h3>모두 맞는 역 '+all.length+'곳</h3>'+renderRows(all,extra.length):'')+'</div>');
    $('lensSheet').onclick=e=>{
     const b=e.target.closest('[data-lensroute]');if(!b)return;
     const {p,s}=rows[+b.dataset.lensroute];
     modal.close();
     atlas.meal(p,s,labels[s.b],()=>{if($('stage').classList.contains('full'))$('expand').click();list()},true,'lens');
    };
   }
   list();
  };
 }
 panel.querySelector('.lensKeys').onclick=e=>{
  const b=e.target.closest('[data-lenskey]');if(b)inspect(scenarios[+b.dataset.lenskey]);
 };
 inspect(best);
}
