/* Only official Google Maps Embed URLs. Existing Maps URLs remain usable without JS. */
(()=>{
 const popup=document.createElement('dialog');
 popup.id='panorama';popup.setAttribute('aria-labelledby','panoTitle');
 popup.innerHTML='<div class="panoHead"><h2 id="panoTitle">거리뷰</h2><button aria-label="거리뷰 닫기" id="panoClose">닫기 ×</button></div><div id="panoTabs"></div><div id="panoFrame"></div><p id="panoState" role="status"></p><div class="panoFoot"><button id="panoWide">주변 100m 다시 찾기</button><a id="panoExternal" target="_blank" rel="noopener noreferrer">Google 지도에서 열기 ↗</a></div>';
 document.body.append(popup);
 const el=id=>popup.querySelector('#'+id);
 let pending,active,stops=[],generation=0;
 async function browserKey(){
  if(!['https:','http:'].includes(location.protocol))return '';
  try{
   const r=await fetch('maps-config.js',{mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store',headers:{'X-LifeMap-View':'street'},signal:AbortSignal.timeout(4000)});
   if(!r.ok)return '';
   const m=(await r.text()).match(/^\s*window\.MAPS_EMBED_BROWSER_KEY\s*=\s*["'](AIza[\w-]{35})["'];?\s*$/);
   return m?.[1]||'';
  }catch{return ''}
 }
 const safePoint=ll=>Array.isArray(ll)&&ll.length===2&&ll.every(Number.isFinite)&&ll[0]>=20&&ll[0]<=46&&ll[1]>=122&&ll[1]<=155;
 function close(){++generation;clearTimeout(pending);el('panoFrame').replaceChildren();popup.close()}
 el('panoClose').onclick=close;
 popup.oncancel=e=>{e.preventDefault();close()};
 async function select(i,radius=35){
  active=i;
  const point=stops[i];
  const coord=point.ll.join(',');
  const token=++generation;
  clearTimeout(pending);el('panoFrame').replaceChildren();el('panoState').textContent='거리뷰 설정을 확인하고 있어요…';el('panoWide').hidden=true;
  el('panoExternal').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(coord);
  el('panoTabs').replaceChildren(...stops.map((x,j)=>{
   const b=document.createElement('button');b.textContent=x.title;b.setAttribute('aria-pressed',String(i===j));b.onclick=()=>select(j);return b;
  }));
  const key=await browserKey();
  if(token!==generation||!popup.open)return;
  const ok=/^AIza[\w-]{35}$/.test(key)&&['https:','http:'].includes(location.protocol);
  clearTimeout(pending);
  const frame=el('panoFrame');frame.replaceChildren();el('panoWide').hidden=!ok;
  const state=el('panoState');
  if(!ok){
   const box=document.createElement('div');box.className='panoEmpty';
   const heading=document.createElement('h3');heading.textContent='Google 지도에서 주변을 둘러보세요.';
   const text=document.createElement('p');text.textContent=location.protocol==='file:'?'로컬 파일에서는 아래 버튼으로 이 위치의 거리뷰를 열 수 있어요.':'아래 버튼을 누르면 이 위치의 거리뷰가 새 탭에서 열려요.';
   box.append(heading,text);frame.append(box);state.textContent='';return;
  }
  const u=new URL('https://www.google.com/maps/embed/v1/streetview');
  u.search=new URLSearchParams({key,location:coord,source:'outdoor',radius,language:'ko',fov:'85'});
  const iframe=document.createElement('iframe');iframe.title=point.title+' 주변 Google 스트리트 뷰';iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true;
  state.textContent='가까운 실외 촬영 지점을 찾고 있어요…';
  pending=setTimeout(()=>{state.textContent='응답이 늦어지고 있어요. 다른 지점이나 외부 지도를 이용해 보세요.'},8500);
  iframe.onload=()=>{if(!iframe.isConnected)return;clearTimeout(pending);state.textContent='반경 '+radius+'m 안의 실외 사진을 요청했어요. 사진이 없거나 다른 길이 보이면 지점을 바꿔 보세요.'};
  iframe.onerror=()=>{clearTimeout(pending);state.textContent='사진에 연결할 수 없어요. 외부 지도에서 확인해 주세요.'};
  iframe.src=u.href;frame.append(iframe);
 }
 el('panoWide').onclick=()=>select(active,100);
 window.openPanorama=(ll,label='선택한 위치')=>{
  ll=ll.map(Number);if(!safePoint(ll))return;
  stops=[{ll,title:label}];
  if(typeof current!=='undefined'&&current&&!lastPlot?.stay){
   const {p,stops:shops,via}=window.routeContext||current;
   const near=q=>Math.abs(q[0]-ll[0])+Math.abs(q[1]-ll[1])<0.000012;
   const shop=shops.find(x=>x&&(near(x.ll)||x.door&&near(x.door.ll)));
   if(shop){
    stops=[{ll:p.center,title:p.title+'역'}];
    const door=via||shop.door||window.MEAL_EXITS?.[p.title]?.[shop.ref];
    if(door)stops.push({ll:door.ll,title:gateLabel(door)});
    const path=via?.path||shop.path;
    const lengths=path.map((v,i)=>i?Math.hypot(v[0]-path[i-1][0],v[1]-path[i-1][1]):0);
    let d=lengths.reduce((a,b)=>a+b,0)/2;
    if(d>45){
     const i=lengths.findIndex(x=>(d-=x)<=0);
     const [x,y]=path[i].map((n,k)=>n+(path[i-1][k]-n)*(-d/lengths[i]));
     stops.push({title:'가는 길',ll:[p.center[0]-y/111000,p.center[1]+x/(111320*Math.cos(p.center[0]*Math.PI/180))]});
    }
    stops.push({ll:shop.ll,title:(labels[shop.b]||shop.name||shop.b)+' 주변'});
   }else if(via&&near(via.ll))stops[0].title=gateLabel(via);else if(near(p.center))stops[0].title=p.title+'역';
  }
  popup.showModal();select(Math.max(0,stops.findIndex(p=>p.ll.every((v,i)=>v===ll[i]))));
 };
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||a.id==='panoExternal'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const u=new URL(a.href);
  if(u.origin!=='https://www.google.com'||u.searchParams.get('map_action')!=='pano')return;
  const ll=(u.searchParams.get('viewpoint')||'').split(',').map(Number);
  if(!safePoint(ll))return;
  e.preventDefault();window.openPanorama(ll);
 },true);
})();
