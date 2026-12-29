(() => {
 const start=document.getElementById('trialStart');
 let run=null;
 const tasks=['첫 화면에서 한국 단골을 바꿔 보세요.','식당을 열어 보세요.','식당의 예산과 인원을 설정하는 곳을 찾아 열어 보세요.'];
 function promptStep(){
  show('사용성 테스트 · '+(run.times.length+1)+'/3','<p>'+tasks[run.times.length]+'</p><button id="trialGo" class="solid">시작하기</button> <button id="trialStop">여기서 마치기</button>');
  document.getElementById('trialGo').onclick=()=>{
   if(!run.times.length)window.scrollTo({top:0,behavior:'instant'});
   if(run.times.length<2)modal.close();
   else {modal.close();openDinner()}
   run.at=performance.now();
  };
  document.getElementById('trialStop').onclick=finish;
 }
 function finish(){
  const {times,clicks}=run;
  run=null;start.textContent='처음 쓰는 분을 위한 3단계 사용성 테스트';
  show('사용성 테스트 결과','<p>완료 '+times.length+'/3 · 누른 횟수 '+clicks+'회</p>'+tasks.map((s,i)=>'<p>'+s+'<br><b>'+(times[i]??'미완료')+'</b></p>').join('')+'<p>테스트 기록은 전송하거나 저장하지 않아요.</p>');
 }
 start.onclick=()=>{
  if(run)return finish();
  show('처음 써 보시나요?','<p>세 가지 과제를 직접 해보세요. 각 과제의 시간과 누른 횟수만 이 화면에서 계산해요. 평소처럼 선택한 단골과 식당 설정은 기기에 남아요.</p><p>중단하려면 하단의 테스트 종료를 누르세요. 새로고침하면 기록이 사라져요.</p><button class="solid" id="trialConsent">참여하기</button>');
  document.getElementById('trialConsent').onclick=()=>{run={times:[],at:null,clicks:0};start.textContent='테스트 종료 및 결과 보기';promptStep()};
 };
 function record(e){
  if(!run?.at||start===e.target)return;
  const step=run.times.length;
  if(e.type==='click')run.clicks++;
  if(!(step===0&&e.type==='change'&&e.target.closest('#pickBrand,#fastBrands')||step===0&&e.type==='click'&&e.target.closest('[data-quick]')||step===1&&e.type==='click'&&e.target.closest('[data-aisle="4"],#mealNear')||step===2&&e.type==='toggle'&&e.target.id==='mealOptions'&&e.target.open))return;
  run.times.push(((performance.now()-run.at)/1000).toFixed(1)+'초');run.at=null;
  setTimeout(()=>{if(run)run.times.length===3?finish():promptStep()},100);
 }
 for(const kind of ['click','change','toggle'])document.addEventListener(kind,record,true);
})();
