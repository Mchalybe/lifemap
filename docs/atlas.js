/* Japan GSI live layers. Coordinates and routes are independent OSM data. */
const pano=ll=>'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(ll.join(','));
const walk=(p,s)=>'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(p.center.join(','))+'&destination='+encodeURIComponent(s.ll.join(','))+'&travelmode=walking';
const streetCache=new Map();
let lastPlot;
window.roadLoaded=(n,path)=>{
 streetCache.set(String(n),path);
 if(lastPlot?.roads===String(n))document.getElementById('walkways')?.setAttribute('d',path);
};
const atlas=(()=>{
 const $=id=>document.getElementById(id); const map=L.map('map',{zoomControl:false,attributionControl:false,minZoom:12,maxZoom:20,scrollWheelZoom:false,touchZoom:true,doubleClickZoom:true,wheelPxPerZoomLevel:90});
 L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
 const ink=L.layerGroup().addTo(map);
 let base,offline,mode='pale',timer,focus,bounds;
 function layer(type){
  mode=type;
  if(base){base.remove();base.off()}clearTimeout(timer);
  document.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',type===b.dataset.layer));
  if(type==='network'){$('map').classList.remove('aerial');base=null;$('mapstate').textContent='';return}
  const photo=type==='seamlessphoto';
  $('map').classList.toggle('aerial',photo);base=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/'+type+'/{z}/{x}/{y}.'+(photo?'jpg':'png'),{maxNativeZoom:18,maxZoom:20,keepBuffer:1});
  $('mapstate').textContent='지도 불러오는 중…';
  let loaded=0,failed=0;
  const update=()=>{$('mapstate').textContent=failed?'배경 지도 일부 누락 · 지도 전환 가능':loaded?'':'배경 지도 지연 · 보행망 표시 중'};
  clearTimeout(timer);timer=setTimeout(update,4800);
  base.on('loading',()=>{loaded=failed=0});
  base.on('tileerror',()=>{failed++;update()});
  base.on('tileload',()=>{loaded++;update()});
  base.addTo(map);
 }
 function paint({p,stops},freq,limit,via=null,meal=null){
  const originLL=via?.ll||p.center;
  window.routeContext={p,stops,via,originLL};
  lastPlot=via?{...p,center:originLL}:p;
  if(p.roads!=null&&!streetCache.has(p.roads)){
   const code=document.createElement('script');code.src='roads/'+p.roads+'.js';code.onload=()=>code.remove();code.onerror=()=>{$('mapstate').textContent='보행망을 읽지 못했어요.';code.remove()};document.head.append(code);
  }
  const [lat,lon]=p.center;
  const toLL=([x,y])=>[lat-y/111000,lon+x/(111320*Math.cos(lat*Math.PI/180))];
  map.closePopup();ink.clearLayers();
  if(offline)offline.remove();
  const pane=map.getPane('roads')||map.createPane('roads');pane.style.zIndex=150;
  const vector=L.SVG.create('svg');vector.setAttribute('viewBox','-1250 -1250 2500 2500');
  vector.innerHTML='<rect x="-1250" y="-1250" width="2500" height="2500" fill="#e3ebe8"/><path id="walkways" d="'+(p.ways||streetCache.get(p.roads)||'')+'" fill="none" stroke="#fff" stroke-width="4"/>';
  offline=L.svgOverlay(vector,[toLL([-1250,-1250]),toLL([1250,1250])],{pane:'roads'}).addTo(map);
  bounds=L.latLngBounds([originLL]);
  const points=[];
  stops.forEach((s,i)=>{
   if(!s||!freq[i])return;
   const path=s.path.map(toLL);path[0]=s.ll;path[path.length-1]=originLL;
   const line={interactive:false,lineCap:'round',lineJoin:'round'};
   L.polyline(path,{...line,color:'#fff',weight:8}).addTo(ink);
   const road=path.slice(1,-1);
   if(road.length>1)L.polyline(road,{...line,color:meal?"#d04b26":colors[i],weight:meal?5:4,dashArray:s.m>limit*75?'5 8':null}).addTo(ink);
   for(const end of [path.slice(0,2),path.slice(-2)])L.polyline(end,{...line,color:'#46545c',weight:3,dashArray:'2 5'}).addTo(ink);
   path.forEach(pt=>bounds.extend(pt));
   bounds.extend(s.ll);points.push({ll:s.ll,i,s});
  });
  if(!focus)home();points.unshift({ll:originLL,i:-1});
  points.forEach(pt=>{
   const {i,s,ll}=pt,station=i<0,title=station?(p.stay?'숙소 '+(p.slot?'B':'A'):via?esc(gateLabel(via)):p.title+'역'):meal?esc(meal.label):labels[s.b]+' '+Math.ceil(s.m/75)+'분';
   pt.marker=L.marker(ll,{title,alt:title,icon:L.divIcon({className:'map-pin',iconSize:[0,0],html:'<button aria-label="'+title+'" style="--pin:'+(station?'#142e35':colors[i])+'"><b>'+(station?(p.stay?'집':via?'출발':'역'):meal?'도착':i+1)+'</b><span>'+title+'</span></button>'}),keyboard:false}).addTo(ink);
   const el=pt.marker.getElement().firstElementChild;
   L.DomEvent.disableClickPropagation(el);
   el.onclick=()=>station?window.openPanorama(originLL,via?'출구':p.stay?'숙소':'역 주변'):meal?meal.open():p.stay?window.openPanorama(s.ll,labels[s.b]):info(i,true);
  });
  function arrange(){
   const used=[];points.forEach(pt=>pt.pixel=map.latLngToContainerPoint(pt.ll));
   points.forEach(({marker,ll})=>{
    const el=marker.getElement().firstElementChild,x=map.latLngToLayerPoint(ll),w=el.offsetWidth;
    const size=map.getSize(),pixel=map.layerPointToContainerPoint(x);
    let a=-w/2,b=-42,best=Infinity;
    if(pixel.x>=0&&pixel.x<=size.x&&pixel.y>=0&&pixel.y<=size.y){
     for(let y=62;y<size.y-57;y+=5){
      const left=y>size.y-114?116:8,right=size.x-w-(y>size.y-180?58:8);
      for(let k=left;k<=right;k+=6){
       const u=k-pixel.x,v=y-pixel.y;
       if(used.some(([l,t,r])=>x.x+u<l+r+6&&x.x+u+w>l-6&&Math.abs(x.y+v-t)<38))continue;
       const cost=(points.some(pt=>{const ptXY=pt.pixel;return ptXY.x>k-5&&ptXY.x<k+w+5&&ptXY.y>y-5&&ptXY.y<y+36})?130:0)+Math.hypot(u+w/2,v+16)+(v>-37&&v<7&&u<5&&u+w>-5?90:0)+(v>0?4:0);
       if(cost<best){best=cost;a=u;b=v}
      }
     }
    }
    used.push([x.x+a,x.y+b,w]);el.style.transform='translate('+a+'px,'+b+'px)';
    const dx=a+w/2,dy=b+16;
    el.style.setProperty('--len',Math.hypot(dx,dy)+'px');el.style.setProperty('--angle',Math.atan2(-dy,-dx)+'rad');
   });
  }
  if(focus)map.off('moveend',focus);
  focus=arrange;map.on('moveend',arrange);
  home();arrange();document.fonts.ready.then(()=>{if(focus===arrange)arrange()});
  $('street').href=pano(originLL);$('street').textContent=p.stay?'숙소 거리뷰 ↗':via?.manual?'출발점 거리뷰 ↗':via?'출구 거리뷰 ↗':'역 거리뷰 ↗';
 }
 function home(){if(bounds)map.fitBounds(bounds,{paddingTopLeft:[75,94],paddingBottomRight:[75,63],maxZoom:18,animate:false})}

 $('plus').onclick=()=>map.zoomIn();$('minus').onclick=()=>map.zoomOut();$('home').onclick=home;
 document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>layer(b.dataset.layer));
 let viaMode=false,gatePick=null,gateVersion=0;
 function stopPick(){
  gateVersion++;gatePick=null;$('gatePrompt')?.remove();$('stage').classList.remove('pickingGate');
 }
 function startPick(p,s,apply){
  stopPick();map.closePopup();
  const v=gateVersion,bar=document.createElement('div');bar.id='gatePrompt';
  bar.innerHTML='<span role="status">지도의 출구 앞 보행로를 누르세요.</span><button>취소</button>';
  stage.append(bar);stage.classList.add('pickingGate');bar.lastChild.onclick=stopPick;
  let busy=false;
  gatePick=async ll=>{
   if(busy)return;busy=true;bar.firstChild.textContent='경로를 계산하고 있어요…';
   try{
    const result=await walkFromPoint(p,s,ll);
    if(gateVersion!==v)return;
    stopPick();apply(result);
   }catch(err){bar.firstChild.textContent=err.message||'다른 지점을 선택하세요.'}
   finally{busy=false}
  };
 }
 function exitView(i){
  const s=current.stops[i],door=s?.door;
  if(!door)return;
  const p=current.p,path=door.path;
  const stops=current.stops.map((v,j)=>i===j?{...s,m:door.m,path}:null);
  if(!$('stage').classList.contains('full'))$('expand').click();
  viaMode=true;
  paint({p,stops},stops.map(Boolean),limit,door);
  $('street').textContent='출구 거리뷰 ↗';
  $('viaNote').innerHTML=esc(current.p.title)+'역 · '+esc(door.code)+' 출구 → '+labels[s.b]+' '+door.m+'m　'+link(walk({center:door.ll},s),'길찾기');

 }
 $('expand').onclick=()=>{const full=$('stage').classList.toggle('full');$('expand').textContent=full?'닫기 ×':'크게 보기';document.body.classList.toggle('expanded',full);map.invalidateSize();
 if(!full&&viaMode){stopPick();viaMode=false;$('stage').classList.remove('hasTicket');map.invalidateSize({animate:false});$('street').textContent='역 거리뷰 ↗';$('viaNote').innerHTML='';paint(current,f,limit)}
 home()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&gatePick&&!document.querySelector('dialog[open]')){stopPick();return}if(!document.getElementById('panorama')?.open&&!document.getElementById('addressPass')?.open&&!e.defaultPrevented&&e.key==='Escape'&&!$('modal').open&&$('stage').classList.contains('full'))$('expand').click()});
 const grip=$('mapGrip'),canvas=$('map'),stage=$('stage');
 let delay,drag,frame;
 const maxH=()=>Math.max(360,Math.floor(innerHeight*.9));
 function resize(h){
  const n=Math.round(Math.min(maxH(),Math.max(300,h)));
  stage.style.setProperty('--user-map-height',n+'px');
  grip.setAttribute('aria-valuenow',n);
 }
 function rememberHeight(){
  try{localStorage.setItem('life:mapHeight',String(canvas.clientHeight))}catch{}
 }
 try{const h=Number(localStorage.getItem('life:mapHeight'));if(h>=300&&h<8000)resize(h)}catch{}
 grip.setAttribute('aria-valuemin','300');
 grip.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  drag={id:e.pointerId,y:e.clientY,h:canvas.clientHeight};
  grip.setPointerCapture(e.pointerId);
 };
 grip.onpointermove=e=>{if(drag?.id===e.pointerId)resize(drag.h+e.clientY-drag.y)};
 grip.onlostpointercapture=()=>{drag=null;rememberHeight()};
 grip.ondblclick=()=>{stage.style.removeProperty('--user-map-height');try{localStorage.removeItem('life:mapHeight')}catch{}home()};
 grip.onkeydown=e=>{
  const h={ArrowUp:canvas.clientHeight-40,ArrowDown:canvas.clientHeight+40,Home:300,End:maxH()}[e.key];
  if(h){e.preventDefault();resize(h);rememberHeight()}
 };
 const arm=()=>{clearTimeout(delay);map.scrollWheelZoom.enable()};
 canvas.addEventListener('pointerenter',()=>{clearTimeout(delay);delay=setTimeout(arm,200)});
 canvas.addEventListener('pointerdown',arm);
 canvas.addEventListener('pointerleave',()=>{clearTimeout(delay);if(!stage.classList.contains('full'))map.scrollWheelZoom.disable()});
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey||stage.classList.contains('full'))arm()},{capture:true,passive:true});
 let prevWidth=0;
 new ResizeObserver(()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   map.invalidateSize({pan:true,animate:false,debounceMoveend:true});
   if(prevWidth!==canvas.clientWidth||stage.classList.contains('hasTicket'))home();
   prevWidth=canvas.clientWidth;
   if(!stage.classList.contains('full')){
    grip.setAttribute('aria-valuemax',Math.max(maxH(),canvas.clientHeight));
    grip.setAttribute('aria-valuenow',canvas.clientHeight);
   }
  });
 }).observe(canvas);
 map.on('zoomend',()=>{canvas.dataset.zoom=String(map.getZoom())});
  map.on('click',e=>{
  const xy=[e.latlng.lat.toFixed(6),e.latlng.lng.toFixed(6)];
  if(gatePick){gatePick(xy.map(Number));return}
  if(selecting!==null){if($('stage').classList.contains('full'))$('expand').click();setStay(selecting,xy.map(Number),'지도에서 고른 숙소');return}
  L.popup({maxWidth:220}).setLatLng(e.latlng).setContent('<b>이 지점 둘러보기</b><p>'+link(pano(xy),'주변 거리뷰')+'　'+link(walk(lastPlot,{ll:xy}),'여기까지 걷기')+'</p><small>가까운 Google 촬영 위치가 열려요. 사진이 없는 곳도 있어요.</small>').openOn(map);
 });
 layer(mode);
 function meal(p,s,label,open,duo=false,kind=duo?'pair':'meal',startAtExit=false){
  if(!$('stage').classList.contains('full'))$('expand').click();
  viaMode=true;
  stage.classList.add('hasTicket');
  stopPick();
  const original=s.door||window.MEAL_EXITS?.[p.title]?.[s.ref];
  function display(fromExit,door=original){
   stopPick();
   const route=fromExit?{...s,m:door.m,path:door.path}:s;
   pocket.dock(p,s,label,open,kind,door,fromExit,display,()=>startPick(p,s,d=>display(true,d)));
   stage.style.setProperty('--ticket',$('viaNote').offsetHeight+'px');
   map.invalidateSize({animate:false});
   paint({p,stops:[route]},[1],duo?limit:dinner.walk,fromExit?door:null,{label,open});
  }
  display(startAtExit&&!!original);
  $('expand').focus({preventScroll:true});
 }
 return {paint,exitView,meal};
})();


