// The static index and the live picker use exactly the same calculations and copy.
function amSources(both=true){
 if(!live)return 'AI 측정 자료 없음 · 메뉴와 도보 정보만 표시해요.';
 const part=(lang,region)=>{
  const row=live[lang].list[0];
  return '<span>'+link('https://www.genrank.com/'+region+'/q/'+row.slug,genQuestion(lang,0))+' <time>'+esc(row.week)+'</time></span>';
 };
 return '출처: GenRank.com · 측정 주 '+(both?part('ko','ko-kr')+' ':'')+part('ja','ja-jp')+(window.SYNC_ERROR?' · 갱신 지연, 저장 자료 사용 중':'');
}
function amResult(r,mode,study){
 const s=mode==='bean'?r.arabica:r.cheap,alt=mode==='bean'?r.cheap:r.arabica;
 const floor=x=>x?.floor?esc(String(x.floor).replace(/^B(\d+)F$/,'지하 $1층').replace(/^(\d+)F$/,'$1층')):'';
 if(!s)return '<h2>'+study.mins+'분 안에 확인된 곳이 없어요</h2><p>'+(alt?esc(alt.label)+' '+(floor(alt)?floor(alt)+' · 실내 이동 제외 ':'')+alt.m+'m예요. 다른 조건을 눌러 보세요.':'근처 역을 바꾸거나 다른 단골 찾기에서 시간을 늘려 보세요.')+'</p>';
 const delta=alt&&alt.price!=null&&s.price!=null?s.price-alt.price:null;
 const walkDiff=alt?s.m-alt.m:0;
 const cost=delta===null?'':delta===0?'같은 가격이에요':Math.abs(delta)+'엔 '+(delta>0?'더 비싸요':'더 저렴해요');
 const travel=walkDiff===0?'같은 거리예요':Math.abs(walkDiff)+'m '+(walkDiff>0?'더 걸어요':'덜 걸어요');
 const leader=study.models&&r.top&&r.top.ref===alt?.ref?'AI '+alt.n+'/'+study.models+' ':'';
 const note=!alt?(mode==='bean'?study.cap+'엔 안에 확인된 대안은 없어요.':'아라비카가 확인된 대안은 없어요.'):alt.ref===s.ref?'가격과 원두가 모두 맞아요.':leader+esc(alt.label)+'보다 '+(cost?cost+' <span>'+travel+'</span>':travel);
 const both=r.both&&alt&&alt.ref!==s.ref?'<div><small>'+esc(r.both.label)+' · 예산과 원두 모두 충족</small></div>':'';
 const floors=[s,alt].filter((x,i)=>x?.floor&&(!i||x.ref!==s.ref)).map(x=>esc(x.label)+' '+floor(x));
 const access=floors.length?'<div><small>'+floors.join(' / ')+' · 실내 이동 시간 제외</small></div>':'';
 return '<h2>'+esc(s.label)+' <small>약 '+Math.ceil(s.m/75)+'분 · '+s.m+'m</small></h2>'+
  '<p>'+(mode==='price'?'최저가 ':'')+(s.price==null?'가격 미확인':link(s.url,s.price+'엔'+(s.from?'부터':'')))+' · '+(s.arabica?'아라비카':'원두 미확인')+(study.models?' · AI 언급 '+s.n+'/'+study.models+(study.leaders.includes(s.b)?' (최다)':''):'')+'</p><strong>'+note+'</strong>'+both+access;
}
function amFinding(d){
 const sub='가격과 원두가 동시에 맞는 역 <em>'+d.both+'곳</em>';
 const ai=d.overpay?'<p class="amCost">AI 최다 언급 체인 중 가격이 확인된 곳만 고르면 예산 내 최저가보다 <b>'+d.overpay+'개 역에서 '+d.overpayMin+(d.overpayMax===d.overpayMin?'':'~'+d.overpayMax)+'엔</b> 더 높아요.</p>':'';
 const excluded=d.overpayUnknown?'<small>이 중 '+d.overpayUnknown+'개 역은 가격을 확인할 수 없는 공동 최다 언급 매장을 차액 계산에서 제외했어요.</small>':'';
 return '<div class="amRange">'+esc(d.area)+' '+d.total+'개 역 · 지도에 연결한 '+d.chains+'개 체인 · 도보 '+d.mins+'분 · 따뜻한 커피 한 잔</div>'+
 '<h2>'+(d.split?'두 가게로 나뉜 역 <em>'+d.split+'곳</em><br>한 가게에서 둘 다 맞는 역 <em>'+d.both+'곳</em>':sub)+'</h2>'+
 '<p>'+d.cap+'엔 이내는 '+d.cheap+'개 역, 아라비카는 '+d.arabica+'개 역에서 확인했어요.</p>'+ai+excluded+
 '<small>'+amSources(false)+'</small>';
}
// Both the static page and the live picker compare the same stations and menus.
function amWindow(d){
 const low=d.cap===350?d:morningData(d.area,350,d.mins);
 if(!low.extra)return null;
 const high=d.cap===350?morningData(d.area,350+low.extra,d.mins):d;
 if(high.both<=low.both)return null;
 return {low,high};
}
function amWindowLabel(d){
 return esc(d.area)+' '+d.total+'개 역 · 도보 '+d.mins+'분 내 아라비카';
}
function morningRender(start){
 const d=morningData(start.city),r=d.rows.find(x=>x.title===start.title);
 const pair=amWindow(d);
 return '<section id="morning" aria-label="여행 첫날 아침 커피 고르기">'+
 '<div class="amIntro"><span class="amEdition">'+esc(r.city)+' · 여행 첫 아침</span><h1>내 단골을 닮은<br>일본 카페 찾기</h1><img src="morning.svg" alt="">'+
 '<div id="amWindow"'+(pair?'':' hidden')+'><div id="amScope">'+amWindowLabel(d)+'</div>'+
 '<div class="amRoll"><button type="button" id="amFlip" aria-pressed="false">'+(pair?'+'+pair.low.extra+'엔 써보기':'예산 변경')+'</button>'+
 '<button type="button" id="amReveal" aria-haspopup="dialog"><span id="amCount" aria-live="polite">'+d.cap+'엔 · '+d.both+'개 역</span> ›</button></div></div></div>'+
 '<noscript><p>'+esc(r.title)+'역 · 도보 5분 · 350엔 이내</p></noscript><div class="amPick"><button id="amStation" aria-haspopup="dialog">'+esc(r.title)+'역 · 도보 5분 ▾</button>'+
 '<div class="amSwitch" role="group" aria-label="커피를 고르는 기준"><button data-am="price" aria-pressed="true">350엔 이내</button><button data-am="bean" aria-pressed="false">아라비카 원두</button></div>'+
 '<div id="amAnswer" aria-live="polite">'+amResult(r,'price',d)+'</div>'+
 '<div class="amActions"><button id="amRoute">걸어갈 길 보기 →</button><button id="amKeep">내일 아침 저장</button></div>'+
 '<small id="amCite">'+amSources()+'</small><button id="amWins" aria-haspopup="dialog"'+(d.wins?'':' hidden')+'>AI 최다 언급 매장보다 싸고 가까운 역 '+d.wins+'곳 ›</button></div></section>'+
 '<aside id="amReturn" hidden></aside>'+
 '<button id="amFriend" hidden>이름을 가리고 둘이 비교하기 ↗</button>'+
 '<section id="amProof"><div id="amFinding" aria-live="polite">'+amFinding(d)+'</div><div class="experiment"><div id="amBars"></div><button id="amRaise" aria-pressed="false">'+(d.extra?'예산을 '+d.extra+'엔 늘리면?':'예산을 바꿔 보기')+'</button><button id="amAudit">역별 매장과 계산 근거 보기 ›</button></div></section>'+
 '<section id="amTrip" aria-label="AI 최다 언급 체인과 내 여행 비교" tabindex="-1" hidden>'+tripRender(d,r,'price')+'</section>'+
 '<noscript><a href="guide.html">일본 체인과 매장 자료 열기</a></noscript>';
}
