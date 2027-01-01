// Keep the original public link navigable. No prefetch, proxy or API calls.
(() => {
 const info=document.createElement('dialog');
 info.id='sourceHelp';
 info.setAttribute('aria-labelledby','sourceTitle');
 info.innerHTML='<form method="dialog"><button aria-label="닫기">닫기</button></form><h2 id="sourceTitle">GenRank 원문</h2><p>원문이 열리지 않나요? 접근 제한(403)이나 요청 한도(429)가 표시되면 잠시 후 다시 시도해 주세요.</p><div></div><a>이 질문의 저장 집계 보기 →</a><a class="openSource" target="_blank" rel="noopener noreferrer">출처: GenRank.com 원문 ↗</a><button type="button">원문 주소 복사</button><input readonly hidden aria-label="원문 주소"><small role="status"></small>';
 document.body.append(info);
 const input=info.querySelector('input'),note=info.querySelector('small');
 info.querySelector('button[type]').onclick=async()=>{
  try{await navigator.clipboard.writeText(input.value);note.textContent='원문 주소를 복사했어요.'}
  catch{input.hidden=false;input.select();note.textContent='선택된 주소를 복사해 주세요.'}
 };
 const backup=info.querySelector('a');
 backup.onclick=()=>info.close();
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||info.contains(a)||a.origin!=='https://www.genrank.com'||e.defaultPrevented)return;
  const m=a.pathname.match(/^\/(ko-kr|ja-jp)\/q\/([a-z0-9-]+)$/);
  if(!m)return;
  a.target='_blank';a.rel='noopener noreferrer';
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const [,country,slug]=m,ko=country==='ko-kr',data=window.FEED?.[ko?'ko':'ja'];
  const record=data&&[...(data.list||[]),data.burger,data.gyudon].find(r=>r?.slug===slug);
  const lang=ko?'ko':'ja',index=data?.list?.findIndex(r=>r?.slug===slug)??-1;
  const scope=index>=0&&typeof genQuestion==='function'?genQuestion(lang,index):
   (ko?'한국 ':'일본 ')+(slug==='restaurant-brands-best-gyudon'?'규동 ':slug.startsWith('restaurant-brands-best-general-3')?'버거 ':'')+'원문';
  info.querySelector('h2').textContent='GenRank · '+scope;
  info.querySelector('.openSource').textContent='출처: GenRank.com · '+scope+' ↗';
  const table=info.querySelector('div');
  table.replaceChildren();
  if(record){
   table.textContent='측정 주 '+record.week+' · AI '+record.models+'곳';
   for(const [name,n] of Object.entries(record.mentions).sort((a,b)=>b[1]-a[1]).slice(0,3)){
    const row=document.createElement('b');
    row.textContent=name+'　'+n+'/'+record.models;table.append(row);
   }
  }
  input.value=a.origin+a.pathname;info.querySelector('.openSource').href=input.value;input.hidden=true;note.textContent='';
  backup.href='measurements.html#'+slug;
  setTimeout(()=>{if(!info.open)info.showModal()},0);
 },true);
})();
