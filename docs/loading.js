// Starts before the deferred app bundle. Rendering the normal page never waits on this timer.
(() => {
 const failed=new Set();
 let complete=false,banner;
 function watch(event){
  const script=event.target;
  if(script instanceof HTMLScriptElement&&script.defer&&script.src){
   failed.add(new URL(script.src).pathname.split('/').pop());
  }
 }
 function clear(){
  banner?.remove();
  banner=null;
 }
 function announce(state){
  if(!document.body)return;
  const waiting=state==='waiting';
  const [title,detail]={
   waiting:['준비가 평소보다 길어지고 있어요','역과 매장 정보가 도착하면 바로 열려요. 먼저 저장된 자료를 볼 수 있어요.'],
   missing:['AI 언급 자료를 불러오지 못했어요','거리와 취향은 계속 비교할 수 있어요. 측정 주와 응답 수는 저장 집계에서 확인하세요.'],
   partial:['일부 기능을 불러오지 못했어요','연결을 확인하고 다시 시도하거나, 역별 가이드에서 매장과 도보 거리를 확인하세요.'],
   failed:['추천 화면을 열지 못했어요','연결을 확인하고 다시 시도하거나, 역별 가이드에서 가까운 매장을 찾아보세요.']
  }[state];
  if(!banner){
   banner=document.createElement('aside');
   banner.id='loadNotice';
   banner.setAttribute('aria-label','생활 번역기 연결 안내');
   banner.innerHTML='<div role="status" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>'+
    '<div class="loadActions"><button type="button">다시 시도</button><a href="measurements.html">저장 집계</a><a href="stations.html">역별 가이드</a></div>'+
    '<button type="button" aria-label="연결 안내 닫기">닫기</button>';
   banner.querySelector('.loadActions button').onclick=()=>location.reload();
   banner.lastChild.onclick=clear;
   document.body.prepend(banner);
  }
  banner.dataset.state=state;
  banner.querySelector('strong').textContent=title;
  banner.querySelector('p').textContent=detail;
  banner.querySelector('.loadActions button').textContent=waiting?'다시 불러오기':'다시 시도';
 }
 function delayed(){
  if(complete)return;
  if(document.body)announce('waiting');
  else setTimeout(delayed,150);
 }
 addEventListener('error',watch,true);
 const timer=setTimeout(delayed,1600);
 document.addEventListener('DOMContentLoaded',()=>{
  complete=true;clearTimeout(timer);removeEventListener('error',watch,true);
  const ready=document.getElementById('instantTabs')?.childElementCount&&
   !document.getElementById('staticResult')&&window.GEO?.plots?.length;
  const data=['ko','ja'].every(code=>{
   const list=window.FEED?.[code]?.list;
   return Array.isArray(list)&&list.length===4&&list.every(r=>r?.models>0&&r?.week&&r?.mentions);
  });
  if(!ready)announce('failed');
  else if(!data)announce('missing');
  else if(failed.size)announce('partial');
  else clear();
 },{once:true});
})();
