'use strict';
// No persistent hotel identifiers, user coordinates or external geocoder.
window.hotelPicker=function(root,stationNames,onChange){
 const selected=[null,null];
 const plot=i=>plots.find(s=>s.title===stationNames()[i]);
 const get=(i,p)=>p&&selected[i]?.station===p.title?selected[i]:null;
 const dist=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*111320*Math.cos(b[0]*Math.PI/180));
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s･・,.-]/g,'');
 const hotels=(window.STAYS||[]).map(h=>({ll:h.slice(4,6),jp:h[0],ref:h[6],title:h[2]||h[1]||h[0],detail:[h[1]?h[0]:'',h[3]].filter(Boolean).join(' · '),q:norm(h.slice(0,4).join(' '))}));
 function sync(){
  for(let i=0;i<2;i++){
   const data=get(i,plot(i));
   if(!data)selected[i]=null;
   const btn=root.querySelector('[data-hotel-pick="'+i+'"]');
   if(!btn)continue;
   btn.textContent=data?'숙소 변경':'숙소 위치 선택';
   const note=root.querySelector('[data-hotel-note="'+i+'"]');
   note.textContent=data?data.title+' · 직접 도보': '선택하면 도보 자동 계산';
   root.querySelector('input[data-stay=minutes][data-side="'+i+'"]').closest('label').hidden=!!data;
  }
 }
  // When the online basemap fails, render surveyed walking edges from the same local graph.
 function fallback(map,el,zone){
  const canvas=document.createElement('canvas');
  canvas.className='hpRoads';el.prepend(canvas);
  walkGraph(zone,el.nextElementSibling).then(graph=>{
   if(!el.isConnected||!modal.open||!map.getPane("mapPane"))return;
   const [south,west]=graph.box,pts=graph.points,edges=graph.edges;
   function draw(){
    const size=map.getSize(),b=map.getBounds(),ctx=canvas.getContext('2d');
    canvas.width=size.x*2;canvas.height=size.y*2;
    const kx=canvas.width/(b.getEast()-b.getWest()),ky=canvas.height/(b.getNorth()-b.getSouth());
    const x=i=>(west+pts[i*2+1]*1e-6-b.getWest())*kx;
    const y=i=>(b.getNorth()-south-pts[i*2]*1e-6)*ky;
    ctx.strokeStyle='#b5c8bf';ctx.lineWidth=3;ctx.beginPath();
    for(let j=0;j<edges.length;j+=3){
     const a=edges[j],c=edges[j+1],u=x(a),v=y(a),r=x(c),t=y(c);
     if(Math.max(u,r)<0||Math.max(v,t)<0||Math.min(u,r)>canvas.width||Math.min(v,t)>canvas.height)continue;
     ctx.moveTo(u,v);ctx.lineTo(r,t);
    }
    ctx.stroke();
   }
   draw();map.on('moveend',draw);
   el.nextElementSibling.textContent='배경 지도 대신 저장된 보행로를 표시해요.';
  }).catch(()=>{el.nextElementSibling.textContent='지도를 불러오지 못했어요. 숙소 목록을 이용해 주세요.'});
 }
 function makeMap(el,ll,zone){
  const map=L.map(el,{minZoom:13,maxZoom:19,zoomAnimation:false,fadeAnimation:false,scrollWheelZoom:false,attributionControl:false}).setView(ll,16);
  let offline=false,tiles=0;
  L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',{maxNativeZoom:18,maxZoom:19})
   .on('tileload',()=>tiles++).on('load',()=>{
    if(!tiles&&!offline&&el.isConnected){offline=true;fallback(map,el,zone)}
   }).addTo(map);
  modal.addEventListener('close',()=>map.remove(),{once:true});
  return map;
 }
 const mapBox='<div class="hpMap"></div><small role="status"></small><small>'+link('https://maps.gsi.go.jp/development/ichiran.html','일본 국토지리원 지도')+' · '+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')+'</small>';
 function pick(i){
  const p=plot(i),old=get(i,p);
  const nearby=hotels.map(h=>({...h,d:dist(h.ll,p.center)})).filter(h=>h.d<=2000).sort((a,b)=>a.d-b.d);
  show('숙소 '+(i?'B':'A')+' · '+p.title+'역',
   '<div id="hp"><p>역 반경 2km 안에서 숙소를 골라 주세요. 역을 거치지 않고 매장까지 계산해요.</p>'+
   (old?'<button id="hpClear">위치 해제 · 역 기준으로 돌아가기</button>':'')+
   '<label>숙소 이름 · 주소 · 좌표<input type="search" id="hpQuery" placeholder="영문·일본어 또는 위도, 경도"></label>'+
   '<button id="hpMapBtn">지도에서 입구 지정</button>'+
   '<div id="hpPin" hidden><small>지도를 끌어 가운데 표시를 숙소 입구에 맞추세요.</small>'+mapBox+
   '<button id="hpUse">가운데 지점 선택</button></div>'+
   '<div id="hpStatus" role="status"></div><div id="hpRows"></div>'+
   '<small>숙소 위치는 이 화면에서만 사용해요. 지도 사용 시 해당 지역의 배경 지도를 불러와요.</small></div>');
  const query=$('hpQuery'),status=$('hpStatus'),rows=$('hpRows');
  let serial=0,map,failedLL,failedHotel;
  function commit(value){
   selected[i]=value;modal.close();sync();onChange();
   root.querySelector('[data-hotel-pick="'+i+'"]').focus({preventScroll:true});
   root.querySelector('#sbResult').scrollIntoView({block:'center'});
  }
  if(old)$('hpClear').onclick=()=>commit(null);
  async function choose({title,ll,jp,ref,detail}){
   const seq=++serial;
   const current=()=>status.isConnected&&modal.open&&seq===serial&&p===plot(i);
   if(dist(ll,p.center)>2000){status.textContent='역에서 2km를 넘어요. 가까운 역으로 바꿔 주세요.';return}
   status.textContent=title+'에서 출발하는 보행로를 계산 중이에요.';
   try{
    const graph=await walkGraph(p.zone,status);
    if(!current())return;
    const shops=window.hotelPaths(graph,ll,p);
    if(!shops.length)throw Error('연결된 매장이 없어요. 다른 입구를 지정해 주세요.');
    commit({station:p.title,title,ll,shops,jp,ref,detail});
   }catch(e){
    if(!current())return;
    failedLL=ll;failedHotel=jp?{title,ll,jp,ref,detail}:null;
    status.textContent=e instanceof TypeError?'도보 계산을 준비하지 못했어요. 새로고침해 주세요.':e.message;
    const retry=document.createElement('button');
    retry.textContent='다시 계산';retry.onclick=()=>choose({title,ll,jp,ref,detail});status.append(retry);
    if(!map&&!e.graphFailed){
     const adjust=document.createElement('button');
     adjust.textContent='이 숙소 입구 다시 지정';adjust.onclick=()=>$('hpMapBtn').click();status.append(adjust);
    }
    status.scrollIntoView({block:'nearest'});
   }
  }
  function preview(){
   serial++;failedLL=null;failedHotel=null;status.textContent='';
   const t=query.value.trim(),q=norm(t),coord=t.match(/^(\d{2}\.\d+)[,\s]+(1\d{2}\.\d+)$/);
   const list=coord?[{title:'입력한 위치',ll:coord.slice(1).map(Number)}]:nearby.filter(h=>h.q.includes(q));
   let limit=8;
   function draw(){
    rows.innerHTML=list.slice(0,limit).map((h,j)=>'<button data-pick-row="'+j+'">'+esc(h.title)+
     '<small>'+esc(h.detail||'')+' · 역에서 직선 '+Math.round(dist(h.ll,p.center))+'m</small></button>').join('')+
     (limit<list.length?'<button id="hpMore">숙소 더 보기</button>':'');
    if(!list.length)rows.textContent='근처에서 찾지 못했어요. 지도에서 직접 지정해 주세요.';
    if($('hpMore'))$('hpMore').onclick=()=>{limit+=12;draw()};
   }
   draw();
   rows.onclick=e=>{const btn=e.target.closest('[data-pick-row]');if(btn)choose(list[Number(btn.dataset.pickRow)])};
  }
  query.oninput=preview;preview();
  $('hpMapBtn').onclick=()=>{
   $('hpMapBtn').hidden=true;$('hpPin').hidden=false;
   map=makeMap($('hpPin').querySelector('.hpMap'),failedLL||old?.ll||p.center,p.zone);
   map.on('movestart',()=>{serial++;status.textContent=''});
   $('hpUse').onclick=()=>{
    const c=map.getCenter(),ll=[c.lat,c.lng];
    const match=failedHotel;
    const same=match?.jp&&dist(match.ll,ll)<=60;
    choose({...(same?match:{title:'지정한 입구'}),ll});
   };
   $('hpUse').scrollIntoView({block:'nearest'});
  };
 }
 root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-hotel-pick]');
  if(btn)pick(+btn.dataset.hotelPick);
 });
 function route(i,brand){
  const hotel=get(i,plot(i));
  const s=hotel?.shops.find(x=>x.b===brand);
  if(!s)return;
  const now=new Date(Date.now()+32400000).toISOString();
  const loc=window.storeLocators?.[brand];
  show('숙소에서 약 '+Math.ceil(s.m/75)+'분 · '+s.m+'m',
   '<div id="hp"><p>'+esc(hotel.title)+' → '+esc(s.name||brand)+'</p>'+mapBox+
   (s.walkNote?'<p class="routeNotice">'+esc(s.walkNote)+'</p>':'')+
   '<small>보행로 '+Math.round(s.roadMeters)+'m · 점선은 입구까지의 추정 연결이에요. 숙소 쪽 '+Math.round(s.startGap)+'m · 매장 쪽 '+Math.round(s.endGap)+'m</small>'+
   '<div class="visitLinks">'+link(walk({center:hotel.ll},s),'Google 도보 길찾기')+
   (loc?link(loc,'공식 매장 찾기'):'')+'</div><small>길찾기를 열면 출발지와 목적지 좌표가 Google에 전달돼요.</small>'+
   '<div class="visitFields"><label>방문일<input type="date" id="hpDay" value="'+now.slice(0,10)+'"></label>'+
   '<label>일본 시간<input type="time" id="hpTime" value="'+now.slice(11,16)+'"></label></div><div id="hpHours" role="status"></div></div>');
  const update=()=>$('hpHours').innerHTML=typeof storeTime==='undefined'?'영업시간 미확인':storeTime.summary(s,$('hpDay').value,$('hpTime').value);
  $('hpDay').oninput=$('hpTime').oninput=update;update();
  const map=makeMap($('hp').querySelector('.hpMap'),hotel.ll,plot(i).zone),points=s.pathLL;
  map.fitBounds(points,{animate:false,padding:[24,32],maxZoom:18});
  const dotted={color:'#9b341c',dashArray:'3 6',weight:4};
  L.polyline(points.slice(1,-1),{color:'#056552',weight:5}).addTo(map);
  for(const line of [points.slice(0,2),points.slice(-2)])L.polyline(line,dotted).addTo(map);
  for(const [ll,label] of [[hotel.ll,'숙소'],[s.ll,'매장']])
   L.circleMarker(ll,{radius:7,color:'white',weight:2,fillColor:label==='숙소'?'#164939':'#bb4121',fillOpacity:1})
    .addTo(map).bindTooltip(label,{permanent:true,direction:(hotel.ll[0]>=s.ll[0])===(label==='숙소')?'top':'bottom'});
 }
 return {get,sync,show:route,clear:()=>selected.fill(null)};
};
