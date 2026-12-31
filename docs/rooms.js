'use strict';
// No automated requests. Only follow a search link chosen by the traveler.
function yenTotal(raw){
 const text=String(raw).normalize('NFKC').trim();
 const match=text.match(/^(?:JPY|¥)?\s*((?:\d{1,3}(?:,\d{3})+|\d+))(?:\.00)?\s*(?:円|엔|JPY)?$/i);
 if(!match)return null;
 const n=Number(match[1].replaceAll(',',''));
 return Number.isSafeInteger(n)&&n>0&&n<=9999999?n:null;
}
function roomSearch({hotel,station,checkin,checkout,party}){
 const term=[hotel?.jp,(station.jp||station.title)+'駅',station.city].filter(Boolean).join(' ');
 const url=new URL('https://www.booking.com/searchresults.ko.html');
 const q=url.searchParams;
 q.set('ss',term+' 日本');
 q.set('selected_currency','JPY');
 q.set('group_adults',String(party));q.set('group_children','0');q.set('no_rooms','1');
 if(checkin&&checkout&&checkin<checkout){
  q.set('checkin',checkin);q.set('checkout',checkout);
 }
 return url.href;
}
(()=>{
 const requests=new Map();
 window.roomLinks=data=>{
  requests.set(String(data.side),data);
  return '<button type="button" class="quoteBtn" data-quote="'+data.side+'">객실료 확인</button>';
 };
 function openQuote(data){
  const {hotel,station,checkin,checkout,party,nights,side}=data;
  const dates=checkin&&checkout&&checkin<checkout;
  const site=window.hotelSites?.[hotel?.ref];
  const name=hotel?.jp?hotel.jp+' · '+station.title+'역':station.title+'역 주변';
  const anchor=(u,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(t)+' ↗</a>';
  show('숙소 '+(side?'B':'A')+' 객실료 확인',
   '<form id="roomQuote"><strong>'+esc(name)+'</strong>'+
   (hotel?.detail?'<small>'+esc(hotel.detail)+'</small>':'')+
   '<p>'+(dates?esc(checkin)+' → '+esc(checkout):'날짜 미지정')+' · '+nights+'박 · 성인 '+party+'명 · 1실</p>'+
   (hotel&&!hotel.jp?'<small>지정한 위치에는 등록된 숙소명이 없어 역 주변을 검색해요. 좌표는 전송하지 않아요.</small>':!hotel?.jp?'<small>현재 역 주변을 검색해요. 예약할 숙소의 위치를 먼저 지정하면 도보 시간도 계산할 수 있어요.</small>':'')+
   '<div class="roomSources">'+anchor(roomSearch(data),dates?'예약 사이트에서 날짜별 검색':'예약 사이트에서 숙소 검색')+
   (site?anchor(site,'숙소 홈페이지 보기'):'')+'</div>'+
   '<small>첫 링크는 Booking.com에 검색어·인원·선택 날짜를 전달해요. 검색 결과에서 지점과 날짜, 인원, 취소 조건을 다시 확인하세요.</small>'+
   '<label for="quoteYen">'+nights+'박 전체 결제액 · 세금 포함</label>'+
   '<input id="quoteYen" inputmode="numeric" maxlength="32" autocomplete="off" placeholder="예) ¥36,500">'+
   '<small>현장 납부 세금까지 더해 엔화로 입력하세요. 원화 환산액은 사용할 수 없어요.</small>'+
   '<div id="quoteStatus" role="status"></div><button type="submit">총액으로 비교하기</button></form>');
  const form=$('roomQuote'),amount=$('quoteYen'),status=$('quoteStatus');
  amount.oninput=()=>{
   const yen=yenTotal(amount.value);
   status.textContent=!amount.value?'':yen?'전체 '+yen.toLocaleString('ko-KR')+'엔 · 1박 평균 약 '+Math.round(yen/nights).toLocaleString('ko-KR')+'엔':'엔화 총액 한 개만 입력하세요.';
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const yen=yenTotal(amount.value);
   if(yen===null||!window.useRoomQuote?.(side,yen)){
    status.textContent='1엔부터 9,999,999엔 사이의 총액을 입력하세요.';amount.focus();return;
   }
   modal.close();
   const result=$('sbResult');
   result.tabIndex=-1;result.focus({preventScroll:true});result.scrollIntoView({block:'center'});
  };
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-quote]');
  if(btn&&requests.has(btn.dataset.quote))openQuote(requests.get(btn.dataset.quote));
 });
})();
