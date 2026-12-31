/* Local Dijkstra, using centimetre weights from the same walking graph as station routes. */
const networks=new Map(),pendingGraphs=new Map(),staySlots=[null,null];
let selecting=null,stayVersion=0;
window.loadWalkGraph=(area,net)=>{
 if(networks.size>=3)networks.delete(networks.keys().next().value);
 networks.set(area,net);
};
function walkGraph(area,status){
 if(!status&&typeof document!=='undefined'){
  status=document.getElementById('waitWalk')||
   document.querySelector('#gateSelect:disabled')?.closest('.otherExits')?.querySelector('[role=status]')||
   document.querySelector('#gatePrompt [role=status]');
 }
 if(networks.has(area))return Promise.resolve(networks.get(area));
 // One network request per area, but a separate slow notice for every waiting screen.
 let request=pendingGraphs.get(area);
 if(!request){
  request=new Promise((resolve,reject)=>{
  const js=document.createElement('script');
  let settled=false;
  const timer=setTimeout(()=>stop(false),15000);
  function stop(ok){
   if(settled)return;
   settled=true;clearTimeout(timer);
   js.onload=js.onerror=null;js.remove();pendingGraphs.delete(area);
   if(ok&&networks.has(area))resolve(networks.get(area));
   else reject(Object.assign(Error('보행 지도를 읽지 못했어요. 연결을 확인하고 다시 시도하세요.'),{graphFailed:true}));
  }
  js.src='net/'+area+'.js';js.onload=()=>stop(true);js.onerror=()=>stop(false);document.head.append(js);
  });
  pendingGraphs.set(area,request);
 }
 if(!status)return request;
 const initial=status.textContent,version=stayVersion;
 const slow=setTimeout(()=>{
  if(!status.isConnected||status.textContent!==initial)return;
  if(status.id==='stayMessage'&&version!==stayVersion)return;
  status.textContent='보행 지도 응답이 늦어지고 있어요. 잠시만 기다려 주세요.';
 },1600);
 return request.finally(()=>clearTimeout(slow));
}
function hotelRoute(graph,center,title,zone,{maxDistance=1400,includeLL=false}={}){
 const [lat,lon]=center,[south,west,north,east]=graph.box;
 const sy=111000,sx=111320*Math.cos(lat*Math.PI/180);
 const edge=Math.min((lat-south)*sy,(north-lat)*sy,(lon-west)*sx,(east-lon)*sx);
 if(edge<0)throw Error('조사 경계 밖이에요. 지도에서 다른 지점을 골라 주세요.');
 const n=graph.points.length/2,adj=Array.from({length:n},()=>[]);
 let start=-1,gap=Infinity;
 const points=adj.map((a,i)=>{
   const x=(west+graph.points[i*2+1]*1e-6-lon)*sx,y=(lat-south-graph.points[i*2]*1e-6)*sy;
   const d=Math.hypot(x,y);if(d<gap){gap=d;start=i}
   return [Math.round(x),Math.round(y)];
 });
 if(gap>100)throw Error('근처 보행로를 찾지 못했어요. 지도에서 건물 입구 쪽을 지정해 주세요.');
 let ways='';
 for(let k=0;k<graph.edges.length;k+=3){
  const u=graph.edges[k],v=graph.edges[k+1],w=graph.edges[k+2]/100;adj[u].push([v,w]);adj[v].push([u,w]);
  if(!includeLL&&Math.abs(points[u][0])<1100&&Math.abs(points[u][1])<1100)ways+='M'+points[u].join(' ')+'L'+points[v].join(' ');
 }
 const cost=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),heap=[];
 function push(node,d){
  let i=heap.length;
  while(i>0){const j=(i-1)>>1;if(heap[j][1]<=d)break;heap[i]=heap[j];i=j}
  heap[i]=[node,d];
 }
 function pop(){
  const root=heap[0],end=heap.pop();
  if(heap.length){
   let i=0;
   while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
    if(heap[j][1]>=end[1])break;heap[i]=heap[j];i=j}
   heap[i]=end;
  }
  return root;
 }
 cost[start]=gap;push(start,gap);
 while(heap.length){
  const [u,d]=pop();if(d!==cost[u])continue;
  for(const [v,w] of adj[u])if(d+w<=maxDistance&&d+w<cost[v]){cost[v]=d+w;prev[v]=u;push(v,cost[v])}
 }
 const best=new Map();
 for(const [node,off,g,b,ref,name,a,c] of graph.shops){
  // Direct routes filter unreliable connections before choosing a brand winner.
  const key=includeLL?ref:b;
  const distance=cost[node]+off;
  if(!Number.isFinite(distance)||distance>maxDistance)continue;
  const m=Math.max(1,Math.round(distance));if(best.get(key)?.m<=m)continue;
  const path=[[Math.round((c-lon)*sx),Math.round((lat-a)*sy)]];
  const pathLL=includeLL?[[a,c]]:null;
  for(let v=node;v!==-1;v=prev[v]){
   path.push(points[v]);
   if(pathLL)pathLL.push([south+graph.points[v*2]*1e-6,west+graph.points[v*2+1]*1e-6]);
  }
  path.push([0,0]);best.set(key,{m,b,g,ref,name,ll:[a,c],path,offset:Math.round(off),detour:m/Math.max(1,Math.hypot(...path[0]))});
  if(pathLL){
   pathLL.push(center.slice());
   const roadCm=Math.round((cost[node]-gap)*100);
   Object.assign(best.get(key),{pathLL:pathLL.reverse(),roadMeters:Math.round(roadCm/100),
    detour:distance/Math.max(1,Math.hypot((c-lon)*sx,(lat-a)*sy))});
  }
 }
 return {title,zone,center,stay:true,opts:[...best.values()],gap:Math.round(gap),edge,ways,...(includeLL?{start}: {})};
}
function zoneFor(ll){
 const distance=p=>Math.hypot((ll[0]-p.center[0])*111000,(ll[1]-p.center[1])*88000);
 return plots.slice().sort((x,y)=>distance(x)-distance(y));
}
async function setStay(slot,ll,title,ref){
 const seq=++stayVersion;
 selecting=null;$('selectPoint').hidden=true;
 $('stayMessage').textContent='보행로를 따라 매장까지 거리를 계산하고 있어요…';
 const regions=[...new Set(zoneFor(ll).filter(p=>Math.abs(p.center[0]-ll[0])<.039&&Math.abs(p.center[1]-ll[1])<.054).map(p=>p.zone))];
 let error='조사 범위 밖이에요. 역 근처 숙소를 골라 주세요.',retry=false;
 for(const z of regions){
  try{
   const graph=await walkGraph(z,$('stayMessage'));if(seq!==stayVersion)return;
   const result=hotelRoute(graph,ll,title,z);
   const twin=staySlots[1-slot];
   if(twin&&Math.hypot(twin.center[0]-ll[0],twin.center[1]-ll[1])<.00005){$('stayMessage').textContent='두 위치가 같아요. 다른 숙소를 골라 주세요.';return}
   result.ref=ref;result.slot=slot;staySlots[slot]=result;
   $('stayMessage').textContent='';drawStays();viewStay(slot);return;
  }catch(e){
   if(seq!==stayVersion)return;
   if(!retry)error=e.message;
   if(e.graphFailed)retry=true;
  }
 }
 if(seq===stayVersion){
  const msg=$('stayMessage');msg.textContent=error;
  if(retry){
   const button=document.createElement('button');button.id='retryStay';button.type='button';
   button.textContent='숙소 경로 다시 계산';button.onclick=()=>setStay(slot,ll,title,ref);msg.append(button);
  }
  msg.scrollIntoView({block:'center'});
 }
}
function viewStay(i){
 const p=staySlots[i];if(!p)return;
 $('stayRoute').hidden=false;
 $('stayName').textContent=(i?'B':'A')+' · '+p.title;
 const r=score(p);atlas.paint(r,f,limit);
 $('stayRoutes').innerHTML=r.stops.map((s,k)=>!f[k]?'':s?'<div><b>'+labels[s.b]+' · '+s.m+'m</b> '+link(walk(p,s),'도보')+' '+link(pano(s.ll),'거리뷰')+measurement(k,s.b)+'</div>':'<p>'+names[k]+' 미확인</p>').join('');
 $('stage').scrollIntoView({block:'nearest'});
}
function closeStay(){if(current){$('stayRoute').hidden=true;atlas.paint(current,f,limit)}}
function drawStays(){
 $('stayList').innerHTML=staySlots.map((p,i)=>{
  const r=p?score(p):null;
  return '<div class="stay"><b>'+(i?'B':'A')+'</b><div>'+(p?'<strong>'+esc(p.title)+'</strong><p>주 '+r.kept+'/'+sum()+'회 조건 충족 · '+r.total.toLocaleString()+'m</p><small>연결 '+p.gap+'m'+(p.edge<75*limit?' · 조사 경계 주의':'')+(p.gap>30?' · 입구 확인 필요':'')+(p.ref?' · '+link('https://www.openstreetmap.org/'+p.ref,'숙소 위치'):'')+'</small>':'<strong>숙소 '+(i?'두 번째':'첫 번째')+'</strong><p>이름·주소 또는 지도에서 선택</p>')+'</div><div>'+(p?'<button data-see="'+i+'">경로 보기</button>':'')+'<button data-stay="'+i+'">'+(p?'변경':'숙소 찾기')+'</button></div></div>';
 }).join('');
 const [a,b]=staySlots.map(p=>p?score(p):null);
 $('stayVerdict').innerHTML='';
 if(a&&b){
  const equal=a.stops.every((s,i)=>!f[i]||Boolean(s&&s.m<=limit*75)===Boolean(b.stops[i]&&b.stops[i].m<=limit*75));
  const compare=a.kept!==b.kept?(a.kept>b.kept?'A':'B')+'에서 주 '+Math.abs(a.kept-b.kept)+'회 더 조건에 맞아요.':!a.count&&!b.count?'두 곳 모두 도보 한도 내 후보가 없어요.':equal&&a.total!==b.total?(a.total<b.total?'A':'B')+'에서 일주일에 '+Math.abs(a.total-b.total).toLocaleString()+'m 덜 걸어요.':'조건에 맞는 횟수는 같아요. 업종별 거리도 확인하세요.';
  const cell=(r,i)=>{const s=r.stops[i];return s?labels[s.b]+' '+s.m+'m'+(s.m>limit*75?' · 초과':evaluate(i,s).full?' · 충족':' · 일부 미충족'):'미확인'};
  $('stayVerdict').innerHTML='<h3>'+compare+'</h3>'+names.map((name,i)=>!f[i]?'':'<div class="line"><span>'+name+'</span><b>'+cell(a,i)+'</b><b>'+cell(b,i)+'</b></div>').join('')+'<small>거리 합계는 시간 안의 매장만 포함해요. 역에서 출발하는 비교와 별도로 계산합니다.</small>';
 }
}
function findStay(i){
 show('숙소 '+(i?'B':'A')+' 찾기','<input id="hotelQuery" type="search" placeholder="호텔 이름, 일본어 주소, 위도와 경도" aria-label="숙소 검색"><button class="solid" id="onMap">지도에서 직접 지정</button><div id="hotels"></div><small>조사한 숙박시설의 등록 이름과 주소를 검색해요. 주소가 없는 곳은 영문·일본어 이름이나 지도에서 찾으세요. 좌표는 링크에 포함하지 않아요.</small>');
 const input=$('hotelQuery');
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s･・,.-]/g,'');
 const d=h=>Math.hypot(h[4]-current.p.center[0],h[5]-current.p.center[1]);
 const hotels=(window.STAYS||[]).map((h,i)=>({i,h,d:d(h),query:norm(h.slice(0,4).join(' '))})).sort((a,b)=>a.d-b.d);
 function preview(){
  const text=input.value.trim(),q=norm(text),coords=text.match(/^([0-9]{2}\.\d+)\s*[, ]\s*(1[0-9]{2}\.\d+)$/);
  const rows=hotels.filter(r=>!q||r.query.includes(q)).slice(0,12);
  $('hotels').innerHTML=coords?'<button id="coord">이 좌표 선택 · '+esc(text)+'</button>':'<small>'+(!q?current.p.title+'역에서 가까운 순':'검색 결과')+'</small>'+ (rows.map(({h,i})=>'<button data-hotel="'+i+'">'+esc(h[2]||h[1]||h[0])+'<small>'+esc((h[1]?h[0]+' ':'')+h[3])+'</small></button>').join('')||'<p>검색된 숙소가 없어요. 지도에서 직접 지정해 보세요.</p>');
  if(coords)$('coord').onclick=()=>{modal.close();setStay(i,coords.slice(1).map(Number),'지정 좌표')};
  $('hotels').querySelectorAll('button[data-hotel]').forEach(btn=>btn.onclick=()=>{const h=window.STAYS[+btn.dataset.hotel];modal.close();setStay(i,[h[4],h[5]],h[2]||h[1]||h[0],h[6])});
 }
 input.oninput=preview;preview();input.focus();
 $('onMap').onclick=()=>{modal.close();selecting=i;$('selectPoint').hidden=false;$('stage').scrollIntoView({block:'center'})};
}
function initStays(){
 drawStays();
 $('closeStay').onclick=closeStay;
 $('cancelPoint').onclick=()=>{selecting=null;$('selectPoint').hidden=true};
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-stay'))findStay(+b.dataset.stay);
  if(b.hasAttribute('data-see'))viewStay(+b.dataset.see);
 });
 $('clearStays').onclick=()=>{stayVersion++;staySlots.fill(null);$('cancelPoint').click();$('stayMessage').textContent='';drawStays();closeStay()};
}
