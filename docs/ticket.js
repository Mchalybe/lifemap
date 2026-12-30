/* The route is drawn from the bundled walking network; no map tiles or location requests. */
(() => {
 const ink='#113e37',orange='#bd4223',paper='#fffdf6';
 function drawPass(p,s,d,route){
  const canvas=document.createElement('canvas');
  canvas.width=1000;canvas.height=route?1420:740;
  const c=canvas.getContext('2d');
  if(!c)throw Error('canvas unavailable');
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function text(t,x,y,size,color=ink,weight=700,max=876){
   c.font=weight+' '+size+'px system-ui, "Malgun Gothic", "Yu Gothic", sans-serif';
   c.fillStyle=color;c.fillText(t,x,y,max);
  }
  rect(0,0,1000,canvas.height,paper);
  rect(0,0,1000,120,ink);
  text('생활 번역기',62,79,49,paper);
  text('LIFE MAP   /   JAPAN',596,75,33,'#bce3cc');
  text('すみません、',62,206,42);
  const name=String(s.name||s.b);
  // Wrap using measured glyphs so long Japanese branch names remain legible.
  c.font='700 66px system-ui, "Malgun Gothic", "Yu Gothic", sans-serif';
  let lines=[''];
  for(const ch of name){
   if(c.measureText(lines.at(-1)+ch).width>876 && lines.length<3)lines.push('');
   lines[lines.length-1]+=ch;
  }
  if(lines.length===2){
   const parts=name.trim().split(/\s+/u);
   if(parts.length===2&&parts.every(t=>c.measureText(t).width<=876))lines=parts;
  }
  const size=lines.length===3?55:66;
  lines.forEach((t,i)=>text(t,62,303+i*(size+12),size,orange));
  const bottom=303+(lines.length-1)*(size+12);
  text('へはどう行けばいいですか？',62,bottom+76,46);
  text('실례합니다. 이 가게로 가려면 어떻게 가나요?',62,bottom+133,32,'#45605b',500);
  if(route){
   rect(0,600,1000,120,'#def0e5');
   text('A   '+route.start,62,655,38,ink,750,610);
   text(p.jp+'駅 周辺',62,697,27,ink,500,610);
   text('약 '+route.distance+'m',706,676,44,ink,750,230);
   const path=(d||s).path;
   const xs=path.map(a=>a[0]),ys=path.map(a=>a[1]);
   const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
   const scale=Math.min(8,760/Math.max(1,w),280/Math.max(1,h));
   const transform=([u,v])=>[500+(u-x-w/2)*scale,955+(v-y-h/2)*scale];
   c.save();c.beginPath();c.rect(0,720,1000,470);c.clip();
   rect(0,720,1000,470,'#e5ece7');
   c.lineJoin=c.lineCap='round';
   const ways=p.ways||streetCache.get(String(p.roads));
   if(ways&&window.Path2D){
    c.save();c.translate(...transform([0,0]));c.scale(scale,scale);
    c.strokeStyle='#fff';c.lineWidth=Math.min(15,Math.max(4,scale*3))/scale;
    c.stroke(new Path2D(ways));c.restore();
   }
   const pts=path.map(transform);
   function line(points,color,width,dash=[]){
    c.beginPath();c.moveTo(...points[0]);
    points.slice(1).forEach(pt=>c.lineTo(...pt));
    c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();
   }
   line(pts,paper,22);
   line(pts.slice(1,-1),ink,12);
   for(const segment of [pts.slice(0,2),pts.slice(-2)])line(segment,'#755445',9,[2,16]);
   function mark([u,v],id,color){
    c.beginPath();c.arc(u,v,34,0,Math.PI*2);c.fillStyle=color;c.fill();
    c.setLineDash([]);c.strokeStyle=paper;c.lineWidth=5;c.stroke();
    text(id,u-14,v+13,37,paper);
   }
   const a=pts.at(-1),b=pts[0],dx=b[0]-a[0],dy=b[1]-a[1];
   const separation=Math.hypot(dx,dy);
   if(separation<80){
    // For near-coincident entrances, keep the endpoints in place and fan the labels out.
    const ux=separation?dx/separation:1,uy=separation?dy/separation:0;
    for(const [point,sign,id,color] of [[a,-1,'A',ink],[b,1,'B',orange]]){
     const label=[point[0]+sign*ux*55,point[1]+sign*uy*55];
     line([point,label],color,4);
     mark(label,id,color);
    }
   }else{mark(a,'A',ink);mark(b,'B',orange)}
   text('↑ N',32,781,29);
   const unit=[1,5,10,20,50,100,200,500].filter(m=>m*scale<180).at(-1);
   if(unit){
    line([[38,1158],[38+unit*scale,1158]],ink,5);
    text(unit+' m',38,1144,23);
   }
   c.restore();
   text('B   '+name,62,1253,36,orange);
   text('보행로 약 '+route.road+'m  ·  점선 추정 약 '+route.gap+'m',62,1304,32);
   text('역 내부 이동 제외  ·  출입구와 실제 통행 가능 여부는 현장에서 확인하세요.',62,1349,25,ink,500);
  }
  text('© OpenStreetMap contributors   ·   openstreetmap.org/copyright',62,canvas.height-26,24,'#49645b',500);
  return canvas;
 }
 window.addRouteTicket=(pass,p,s,d)=>{
  // Only public station points and known exits may appear as origins in exports.
  const station=!p.stay&&window.GEO.plots.find(row=>row.title===p.title);
  const gate=station&&d&&!d.manual&&gateChoices(station).find(g=>g.ref===d.ref);
  const origin=station&&(d?gate?.ll:station.center);
  const destination=encodeURIComponent(s.ll.join(','));
  const url=origin?walk({center:origin},s):'https://www.google.com/maps/dir/?api=1&destination='+destination+'&travelmode=walking';
  const start=station&&station.title+'역 '+(gate?gateLabel(gate)+(gate.unnamed?'':' 후보'):'대표점');
  const route=origin?{...walkBreakdown(p,s,d),start}:null;
  if(!station)pass.querySelector('section p')?.remove();
  const box=document.createElement('div');box.className='ticketTools';
  box.innerHTML='<div class="ticketOrigin"></div><button type="button" class="ticketSave">길카드 이미지 저장</button><div class="ticketCopy"><button type="button">일본어 복사</button><button type="button">길찾기 링크 복사</button></div><small role="status"></small>';
  pass.append(box);
  box.querySelector('.ticketOrigin').textContent=route?start+' → 매장 · 약 '+route.distance+'m':'지정한 출발점은 제외하고 매장 정보만 담아요.';
  const status=box.querySelector('small');
  status.textContent=route?'오프라인용 약도와 일본어 문장을 한 장에 담아요.':'현재 위치는 저장하거나 복사하지 않아요.';
  const [save,phrase,link]=box.querySelectorAll('button');
  async function copy(value,success){
   box.querySelector('textarea')?.remove();
   try{await navigator.clipboard.writeText(value);status.textContent=success}
   catch{
    const field=document.createElement('textarea');
    field.value=value;field.readOnly=true;field.setAttribute('aria-label','복사할 내용');
    box.append(field);field.select();status.textContent='선택된 내용을 직접 복사하세요.';
   }
  }
  phrase.onclick=()=>copy('すみません、'+(s.name||s.b)+'へはどう行けばいいですか？','일본어 문장을 복사했어요.');
  link.onclick=()=>copy(url,route?'Google 지도 도보 링크를 복사했어요. 경로가 달라질 수 있어요.':'출발점 없이 Google 지도 링크를 복사했어요.');
  save.onclick=()=>{
   try{
    const image=drawPass(p,s,d,route);
    const a=document.createElement('a');a.download='LifeMap-'+(station?station.jp+'-':'')+'walk.png';
    a.href=image.toDataURL('image/png');box.append(a);a.click();a.remove();
    status.textContent='저장 창이 뜨지 않으면 아래 이미지를 길게 눌러 저장하세요.';
    const preview=new Image();preview.src=a.href;preview.alt='일본어 길 안내 카드';
    box.querySelector('img')?.remove();box.append(preview);
   }catch{status.textContent='이미지를 만들지 못했어요. 대신 화면을 캡처하세요.'}
  };
 };
})();
