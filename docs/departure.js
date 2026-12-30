/* A user-picked public map point is temporary and never persisted. */
function gateLabel(d){
 if(d.manual)return '직접 지정';
 if(d.unnamed)return d.code+' 후보';
 const ko={東口:'동쪽',西口:'서쪽',南口:'남쪽',北口:'북쪽',中央口:'중앙',正面口:'정면'};
 const code=String(d.code).normalize('NFKC');
 return (ko[code]||code)+(/^\d+$/.test(code)?'번 출구':' 출구');
}
function departureInfo(p,s,door,fromExit,pick,change){
 const menu=document.createElement('div');menu.className='gateMenu';
 const guide=window.GATE_GUIDES?.[p.jp];
 const more=document.createElement('button');
 more.textContent=door?.manual?'선택한 지점':door?'출구 정보':'출구 확인';
 more.onclick=()=>{
  const desc=door?.manual?'지도에 직접 지정한 임시 출발점이에요. 저장 목록에는 남지 않아요.':!door?'이 매장까지 연결할 출구 경로를 확인하지 못했어요. 역 대표점에서 계산한 거리예요.':
    (door.unnamed?'이름이 없는 출입구예요. 역 중심에서 본 방향으로 표시했어요.':('현지 표기 · '+esc(door.code)))+
    '<br>'+({rail:'철도 출입구와 역의 위치를 비교한 후보예요. 현장 표지판을 확인하세요.',building:'역 건물에 연결된 출입구예요.',relation:'지도에 이 역의 출입구로 등록된 지점이에요.',name:'역 이름으로 연결한 출구 후보예요.'}[door.proof]||'출구 후보예요.')+
    '<br>보행로까지 약 '+door.offset+'m는 추정 거리예요. '+link('https://www.openstreetmap.org/'+door.ref,'출입구 위치');
  show(esc(p.title)+'역 출발점','<div id="gateInfo"><p>'+desc+'</p><p>지하 통로와 개찰구부터 출구까지 걸리는 시간은 포함되지 않아요. 다른 출구로 나왔다면 지도의 걷기 가능한 길을 선택하세요.</p>'+(guide?'<p>'+link(guide,'역 안내 확인')+'</p>':'')+'<button id="pickFromInfo">지도에서 출발점 지정</button></div>');
  const exits=(p.exits.length?p.exits:(window.STATION_GATES?.[p.title]||[])).filter(d=>!d.unnamed);
  const named=exits.filter(d=>d.ref!==door?.ref&&exits.filter(e=>e.code===d.code).length===1);
  if(named.length&&!reviewed(p,s)?.indoor){
   const field=document.createElement('div');field.className='otherExits';
   field.innerHTML='<label>다른 출구부터 계산<select id="gateSelect"><option value="">번호 또는 이름 선택</option>'+named.map((d,i)=>'<option value="'+i+'">'+esc(gateLabel(d))+'</option>').join('')+'</select></label><small role="status">선택한 출구는 이번 지도에서만 사용해요.</small>';
   $('pickFromInfo').before(field);
   const select=$('gateSelect'),msg=field.querySelector('small');
   select.onchange=async()=>{
    if(select.value==='')return;
    const exit=named[+select.value];
    select.disabled=true;msg.textContent='보행로를 확인하고 있어요…';
    try{
     const r=await walkFromPoint(p,s,exit.ll);
     if(!field.isConnected||!modal.open||!$('stage').classList.contains('full'))return;
     if(r.m>180&&r.detour>2.2)throw Error('우회가 큰 경로예요. 다른 출구를 선택해 주세요.');
     modal.close();change({...exit,m:r.m,path:r.path,offset:r.offset,detour:r.detour,temporary:true});
    }catch(e){msg.textContent=e.message;select.value=''}
    finally{select.disabled=false}
   };
  }
  $('pickFromInfo').onclick=()=>{modal.close();pick()};
 };
 const choose=document.createElement('button');choose.id='chooseGate';choose.textContent='◎ 출발점 지정';choose.onclick=pick;
 menu.append(more);
 if(guide&&!door){const a=document.createElement('a');a.href=guide;a.textContent='역 안내 ↗';a.target='_blank';a.rel='noopener noreferrer';menu.append(a)}
 menu.append(choose);return menu;
}
async function walkFromPoint(p,s,ll){
 const scale=x=>111320*Math.cos(x*Math.PI/180);
 const dist=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*scale(a[0]));
 if(dist(p.center,ll)>500)throw Error('역에서 500m 이내의 지점을 골라 주세요.');
 const graph=await walkGraph(p.zone);
 let record=graph.shops.find(x=>x[4]===s.ref);
 if(!record){
  const [south,west]=graph.box;let gap=Infinity,node=-1;
  for(let i=0;i<graph.points.length;i+=2){
   const d=dist(s.ll,[south+graph.points[i]*1e-6,west+graph.points[i+1]*1e-6]);
   if(d<gap){gap=d;node=i/2}
  }
  record=[node,gap,s.g,s.b,s.ref,s.name,...s.ll];
 }
 if(record[1]>40)throw Error('매장 입구와 보행로 간격이 커요. 길찾기를 이용하세요.');
 const r=hotelRoute(projectWalkStart({...graph,shops:[record]},ll),ll,p.title,p.zone);
 const dest=r.opts[0];
 if(r.gap>28)throw Error('보행로에서 멀어요. 길 위를 다시 눌러 주세요.');
 if(!dest)throw Error('1.4km 이내로 연결되는 길이 없어요. 다시 선택하세요.');
 const [a,b]=p.center;
 const path=dest.path.map(([x,y])=>[(ll[1]-b)*scale(a)+x*scale(a)/scale(ll[0]),(a-ll[0])*111000+y]);
 return {manual:true,ll,code:'직접 지정',offset:r.gap,path,m:dest.m,detour:dest.detour};
}
