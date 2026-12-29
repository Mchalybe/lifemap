const districts={
 '홋카이도·도호쿠':'삿포로 아오모리 모리오카 센다이 아키타 야마가타 고리야마',
 '간토':'도쿄 요코하마 사이타마 지바 미토 우쓰노미야 다카사키',
 '주부':'나고야 시즈오카 기후 고후 나가노 니가타 도야마 가나자와 후쿠이',
 '간사이':'오사카 교토 고베 나라 오쓰 와카야마 욧카이치',
 '주고쿠·시코쿠':'히로시마 오카야마 돗토리 마쓰에 시모노세키 다카마쓰 마쓰야마 고치 도쿠시마',
 '규슈·오키나와':'후쿠오카 사가 나가사키 구마모토 오이타 미야자키 가고시마 나하'
};
const provinces={'고리야마':'후쿠시마','미토':'이바라키','우쓰노미야':'도치기','다카사키':'군마','고베':'효고','나고야':'아이치','나하':'오키나와','삿포로':'홋카이도','가나자와':'이시카와','센다이':'미야기','요코하마':'가나가와','마쓰에':'시마네','다카마쓰':'가가와','모리오카':'이와테','시모노세키':'야마구치','마쓰야마':'에히메','고후':'야마나시','오쓰':'시가','욧카이치':'미에'};
function cityTabs(){
 const top=cities.slice(0,6);
 if(!top.includes(city))top[5]=city;
 $('cities').innerHTML=top.map(c=>btn('city',cities.indexOf(c),c,city===c)).join('')+'<button id="allCities" aria-haspopup="dialog">전국 보기 ＋</button>';
 $('allCities').onclick=()=>show('어디로 떠나세요?', '<p>조사한 '+cities.length+'개 도시 · '+plots.length+'개 역에서 골라 보세요. 숫자는 비교 가능한 역 수예요.</p>'+Object.entries(districts).map(([name,cs])=>'<h3>'+name+'</h3><div class="areaGrid">'+cs.split(' ').filter(c=>cities.includes(c)).map(c=>btn('city',cities.indexOf(c),c+' <small>'+plots.filter(p=>p.city===c).length+'</small>',city===c)).join('')+'</div>').join(''));
}
