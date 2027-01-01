// Menu evidence is intentionally separate from mentions and subjective taste.
const moreDishes={
 'マクドナルド':['맥도날드','기본 햄버거 단품','ハンバーガー',190,'버거','https://www.mcdonalds.co.jp/products/1010/'],
 'なか卯':['나카우','닭고기 달걀 덮밥','親子丼の並盛',480,'덮밥','https://www.nakau.co.jp/jp/menu/detail/in/4818.html'],
 'はなまるうどん':['하나마루 우동','가케우동 소','かけうどんの小',360,'면','https://www.hanamaruudon.com/menu/02_6.html'],
 'サイゼリヤ':['사이제리야','밀라노풍 도리아','ミラノ風ドリア',320,'양식','https://www.saizeriya.co.jp/menu-popular/2101/'],
 'ゼッテリア':['젯테리아','젯핀 치즈버거','絶品チーズバーガー',590,'버거','https://www.zetteria.jp/menu/zeppin010001.html'],
 'ケンタッキーフライドチキン':['KFC','치킨 필레 버거','チキンフィレバーガー',440,'버거','https://japan.kfc.co.jp/news_release/8119'],
 'ミスタードーナツ':['미스터도넛','시루소바 · 취급점 한정','汁そば',396,'면','https://www.misterdonut.jp/m_menu/yamucha/y01.html'],
 'ちゃんぽん亭':['오미 짬뽄테이','채소 짬뽄','近江ちゃんぽん',null,'면','https://chanpontei.com/menu/'],
 '桂花ラーメン':['게이카 라멘','라멘','桂花ラーメン',null,'면','https://www.keika-raumen.co.jp/shop_kmkt.html'],
 '肉汁餃子のダンダダン':['단다단','군만두','肉汁焼餃子',null,'만두','https://www.bestmore.jp/tenpo/gifuekimae'],
 '奥出雲 大橋':['오쿠이즈모 오하시','이즈모 소바','出雲そば',null,'면','https://www.kankou-matsue.jp/gourmet/desc/?cat=%E3%81%9D%E3%81%B0&store=74635'],
 'BABAKE':['바바케','나가사키 닭육수 돈코츠 라멘','長崎鶏ガラとんこつらーめん',null,'면','https://www.amu-n.co.jp/floor/detail/index_cd-000240.html']
};
const mealTraits={
 'すき家':['밥','소고기'],'吉野家':['밥','소고기'],'松屋':['밥','소고기'],'なか卯':['밥','닭고기','달걀'],
 'かつや':['밥','돼지고기','튀김'],'やよい軒':['밥','돼지고기','반찬','밥 리필'],'サイゼリヤ':['밥','치즈'],
 '日高屋':['국물','라멘'],'ちゃんぽん亭':['국물','채소'],'丸亀製麺':['국물','우동'],'はなまるうどん':['국물','우동'],
 'ミスタードーナツ':['국물','닭육수'],'桂花ラーメン':['국물','라멘'],'BABAKE':['국물','라멘','닭육수'],'奥出雲 大橋':['메밀면'],
 'モスバーガー':['생선','튀김'],'ケンタッキーフライドチキン':['닭고기','튀김'],'マクドナルド':['소고기'],'ゼッテリア':['치즈'],
 '肉汁餃子のダンダダン':['군만두'],'餃子の王将':['군만두']
};
const mealProfiles=[
 ['직접 선택','전체',700,[]],['한솥','덮밥',500,['밥','닭고기']],['역전우동','면',500,['국물','우동']],
 ['홍콩반점','면',700,['국물','채소']],['돈까스클럽','돈가스',900,['돼지고기','튀김']],['본도시락','정식',900,['밥','반찬']],
 ['롯데리아','버거',700,['생선','튀김']],['맘스터치','버거',500,['닭고기','튀김']],['버거킹','버거',500,['소고기']],
 ['맥도날드','버거',700,['치즈']],['김밥천국','만두',500,['군만두']],['한솥 · 소불고기','덮밥',500,['밥','소고기']]
];
const foodSignals={
 '덮밥':{id:'gyudon',slug:'restaurant-brands-best-gyudon',label:'규동',brands:['すき家','吉野家','松屋','なか卯']},
 '버거':{id:'burger',slug:'restaurant-brands-best-general-3-ja',label:'버거',brands:['モスバーガー','マクドナルド','ケンタッキーフライドチキン','ゼッテリア']}
};
function foodRecord(config,lang='ja'){
 if(!config)return null;
 const country=window.FEED?.[lang],row=country?.[config.id];
 return row?.slug===config.slug&&row.models>0&&row.week&&row.week===country.run&&row.mentions?row:null;
}
function foodSignal(b){
 const config=Object.values(foodSignals).find(x=>x.brands.includes(b));
 const row=foodRecord(config);
 if(!row)return null;
 const n=Math.max(row.mentions[b]||0,row.mentions[b+'（ZETTERIA）']||0);
 return {n,total:row.models,week:row.week,label:config.label,url:'https://www.genrank.com/ja-jp/q/'+config.slug};
}
function foodPrice(d,people){return d[3]==null?'가격 미확인':cash(d[3]*people)+(['맥도날드','사이제리야','젯테리아'].includes(d[0])?'부터':'')}
function traitOptions(kind){
 return [...new Set(Object.entries(mealTraits).flatMap(([b,t])=>kind==='전체'||diningMenus[b][4]===kind?t:[]))];
}
function flavorHits(b,pref){return (pref.tags||[]).filter(t=>mealTraits[b]?.includes(t))}
function mealInsight(p,pref){
 const config=foodSignals[pref.kind]||(pref.kind==='전체'?foodSignals['덮밥']:null);
 if(!config)return '';
 if(!foodRecord(config))return '<small>'+config.label+' 집계를 읽지 못해 AI 비교를 쉬고 있어요. <a href="measurements.html#'+config.slug+'">저장 집계 확인</a></small>';
 const rows=config.brands.map(b=>({b,ai:foodSignal(b),s:window.MEALS[p.title]?.find(s=>s.b===b)})).sort((a,b)=>b.ai.n-a.ai.n||(a.s?.m??Infinity)-(b.s?.m??Infinity));
 const ai=rows[0].ai;
 const within=rows.filter(r=>r.s&&!reviewed(p,r.s)?.indoor&&r.s.m<=pref.walk*75);
 const nearest=within.slice().sort((a,b)=>a.s.m-b.s.m)[0];
 const best=within[0];
 const insight=!best?'도보 한도 안에 확인된 지점이 없어요.':best!==nearest?diningMenus[best.b][0]+'보다 '+diningMenus[nearest.b][0]+'까지 '+(best.s.m-nearest.s.m)+'m 덜 걸어요.':diningMenus[best.b][0]+' · 도보권에서 언급 수가 가장 많고 가장 가까워요.';
 const area=plots.filter(q=>q.city===p.city);
 const uncovered=area.filter(q=>{
  const close=rows.filter(r=>window.MEALS[q.title]?.some(s=>s.b===r.b&&!reviewed(q,s)?.indoor&&s.m<=pref.walk*75));
  return close.length&&close.every(r=>r.ai.n<ai.n);
 });
 const ko=mealProfiles[pref.profile]?.[0],kr=foodRecord({id:'burger',slug:'restaurant-brands-best-general-3'},'ko');
 const base=kr?.mentions[ko];
 return '<details class="mealProof"><summary>'+ai.label+' · AI 언급과 예상 거리 비교</summary><p>'+insight+'</p>'+
 rows.map(({b,s,ai})=>'<div><span>'+diningMenus[b][0]+' · '+ai.n+'/'+ai.total+'</span><b>'+(s?reviewed(p,s)?.indoor?'시간 미확인':s.m+'m':'미확인')+'</b></div>').join('')+
 '<p>'+p.city+' '+area.length+'개 역 중 '+uncovered.length+'곳은 최다 언급 체인만 고르면 '+pref.walk+'분 안의 다른 후보를 놓쳐요.</p>'+
 (base&&pref.kind==='버거'?'<p>한국 '+esc(ko)+' · '+base+'/'+kr.models+' '+link('https://www.genrank.com/ko-kr/q/'+kr.slug,'한국 버거 원문')+' '+esc(kr.week)+'</p>':'')+
 '<small>'+link(ai.url,'출처: GenRank.com · 일본 '+ai.label+' 원문')+' · 측정 주 '+esc(ai.week)+' · <a href="measurements.html#'+config.slug+'">집계 보기</a><br>지도에 연결한 체인 기준. 일본 질문의 AI 언급은 체인 단위이며 이 메뉴의 평가가 아니에요. 국가별 질문과 집계 단위가 달라요.</small></details>';
}
