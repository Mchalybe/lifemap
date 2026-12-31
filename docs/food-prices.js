// Japanese menus, one item including tax. checked is the review date, not a price guarantee.
// Fractions are dropped only for a single takeaway purchase. Tax on a basket can differ.
// https://www.sej.co.jp/products/sevencafe/
// https://www.ministop.co.jp/corporate/release/assets/pdf/20260415_10.pdf#page=2
window.foodPrices = [
 // Cafés. Preserve the chain's actual size, preparation and lowest published price.
 ['スターバックス','브루드 커피 핫 Short','ブリュード コーヒー（ホット・Short）',415,'coffee','https://menu.starbucks.co.jp/4524785000032','415엔부터 · 매장 내 이용, 지점별 상이'],
 ['スターバックス','브루드 커피 아이스 Short','ブリュード コーヒー（アイス・Short）',415,'iced','https://menu.starbucks.co.jp/4524785000018','415엔부터 · 매장 내 이용, 지점별 상이'],
 ['スターバックス','아이스 두유 라테 Short','ソイ ラテ（アイス・Short）',475,'soy','https://menu.starbucks.co.jp/4524785047402','475엔부터 · 매장 내 이용, 지점별 상이'],
 ['コメダ珈琲店','코메다 블렌드','コメダブレンド',460,'coffee','https://www.komeda.co.jp/menu/detail.html?cat=1-2&item=10001','460엔부터 · 지점별 460~700엔'],
 ['コメダ珈琲店','아이스커피','アイスコーヒー',460,'iced','https://www.komeda.co.jp/menu/detail.html?cat=1-2&item=10021','460엔부터 · 지점별 460~700엔, 기본 가당'],
 ['タリーズ','오늘의 커피 Short','本日のコーヒー（Short）',430,'coffee','https://www.tullys.co.jp/menu/drink/coffee/todays.html','Short 한 잔 · 매장과 포장 동일가'],
 ['タリーズ','아이스커피 Short','アイスコーヒー（Short）',430,'iced','https://www.tullys.co.jp/menu/drink/coffee/iced.html','Short 한 잔 · 매장과 포장 동일가'],
 ['タリーズ','아이스 두유 라테 Short','ソイラテ（アイス・Short）',530,'soy','https://www.tullys.co.jp/menu/drink/coffee/soymilk.html','Short 한 잔 · 매장과 포장 동일가'],
 ['ドトール','블렌드 커피 S','ブレンドコーヒー（S）',300,'coffee','https://www.doutor.co.jp/app/dcs/menu/detail/20110907153810.html','매장과 포장 동일가 · 일부 지점 상이'],
 ['ドトール','아이스커피 S','アイスコーヒー（S）',300,'iced','https://www.doutor.co.jp/dcs/menu/detail/20110912122047.html','매장과 포장 동일가 · 일부 지점 상이'],
 ['ドトール','아이스 두유 라테 S','アイス豆乳ラテ（S）',420,'soy','https://www.doutor.co.jp/dcs/menu/detail/2096.html','매장과 포장 동일가 · 일부 지점 상이'],

 // Convenience stores. The same category does not imply the same weight or cup size.
 ['7-ELEVEN','핫커피 R','ホットコーヒー R',140,'coffee','https://www.sej.co.jp/products/sevencafe/','포장 단품 · 표시가 140.40엔, 세븐카페 취급점'],
 ['7-ELEVEN','아이스커피 R','アイスコーヒー R',140,'iced','https://www.sej.co.jp/products/sevencafe/','포장 단품 · 표시가 140.40엔, 세븐카페 취급점'],
 ['7-ELEVEN','참치마요 주먹밥','手巻おにぎり　ツナマヨネーズ',196,'breakfast','https://www.sej.co.jp/products/a/item/041909','포장 단품 · 표시가 196.56엔, 간토·긴키 등 판매 지역 한정'],
 ['7-ELEVEN','나나치키','ななチキ',250,'snack','https://www.sej.co.jp/products/a/item/150398','포장 단품 · 표시가 250.56엔'],
 ['7-ELEVEN','세븐 프리미엄 생수 550ml','７プレミアム　天然水　５５０ｍｌ',108,'water','https://www.sej.co.jp/products/a/7premium/cat/110020000000000/','포장 1병 · 동일 용량 지역별 상품'],
 ['LAWSON','핫커피 S','コーヒー(S)',160,'coffee','https://www.lawson.co.jp/recommend/original/detail/1390651_1996.html','포장 표준가 · 마치카페 취급점'],
 ['LAWSON','아이스커피 S','アイスコーヒー(S)',160,'iced','https://www.lawson.co.jp/recommend/original/detail/1390659_1996.html','포장 표준가 · 마치카페 취급점'],
 ['LAWSON','참치마요 주먹밥','手巻おにぎり　シーチキン®マヨネーズ',171,'breakfast','https://www.lawson.co.jp/recommend/original/detail/1532767_1996.html','포장 표준가 · 내추럴 로손 제외'],
 ['LAWSON','가라아게군 레귤러','からあげクン　レギュラー',288,'snack','https://www.lawson.co.jp/sp/recommend/original/detail/1390563_2168.html','포장 표준가 · 한 팩 기준'],
 ['LAWSON','생수 600ml','天然水　600ml',116,'water','https://www.lawson.co.jp/recommend/original/detail/1426184_1996.html','포장 표준가 · 1병'],
 ['FamilyMart','블렌드 커피 S','ブレンドS',158,'coffee','https://www.family.co.jp/goods/cafe/0212342.html','포장 일반가 · 취급점 기준'],
 ['FamilyMart','아이스커피 S','アイスコーヒーS',158,'iced','https://www.family.co.jp/goods/cafe/0212380.html','포장 일반가 · 취급점 기준'],
 ['FamilyMart','참치마요 주먹밥','手巻　シーチキン®マヨネーズ',198,'breakfast','https://www.family.co.jp/goods/omusubi/0410113.html','포장 일반가 · 지역별 취급 상이'],
 ['FamilyMart','파미치키','ファミチキ',259,'snack','https://www.family.co.jp/goods/friedfoods/0253116.html','순살 한 조각 · 포장 일반가, 지역별 상이'],
 ['FamilyMart','니가타 쓰난 생수 600ml','新潟県津南の天然水　600ml',118,'water','https://www.family.co.jp/goods/drink/4251934.html','포장 일반가 · 1병, 지역별 취급 상이'],
 ['MINISTOP','핫커피 S','ホットコーヒー Sサイズ',140,'coffee','https://www.ministop.co.jp/syohin/coffee/','포장 단품 · 표시가 140.40엔, 고속도로점 제외'],
 ['MINISTOP','아이스커피 S','アイスコーヒー Sサイズ',150,'iced','https://www.ministop.co.jp/syohin/coffee/','포장 단품 · 표시가 150.12엔, 고속도로점 제외'],
 ['MINISTOP','참치마요 주먹밥','手巻ツナマヨネーズ',159,'breakfast','https://www.ministop.co.jp/corporate/release/assets/pdf/3c15dd173dc090c878ba57f8621b5e99_2.pdf#page=3','2026년 3월 발표 포장 단품가 · 표시가 159.84엔, 현장 확인'],
 ['MINISTOP','고쿠우마 프라이드치킨','極旨フライドチキン',375,'snack','https://www.ministop.co.jp/syohin/products/detail017284.html','포장 단품 · 표시가 375.84엔, 일부 점포 제외'],
 ['MINISTOP','홋카이도 우유 소프트아이스크림','北海道ミルクソフト（食べるスプーン付）',345,'dessert','https://www.ministop.co.jp/syohin/products/detail046290.html','포장 단품 · 표시가 345.60엔, 할인 전'],

 // A boxed meal is an explicit alternative, never evidence of a restaurant branch.
 ['FamilyMart','파미마 김 도시락','ファミマ・ザ・海苔弁当',498,'meal','https://www.family.co.jp/goods/obento/0616461.html','편의점 포장 · 전국 출시, 매장별 재고 확인'],
 ['FamilyMart','규동 덮밥 · 간사이','【関西】牛丼',598,'meal','https://www.family.co.jp/goods/obento/0736466.html','편의점 포장 · 간사이 판매점 한정'],
 ['FamilyMart','규동 덮밥 · 주고쿠·시코쿠','【中国・四国】牛丼',598,'meal','https://www.family.co.jp/goods/obento/0737043.html','편의점 포장 · 주고쿠·시코쿠 판매점 한정'],
 ['LAWSON','소금 양념 돼지갈비 도시락','旨塩だれの炙り豚カルビ弁当(麦入りご飯)',545,'meal','https://www.lawson.co.jp/recommend/original/detail/1534955_1996.html','편의점 포장 · 보리밥, 오키나와·내추럴 로손 제외'],
 ['LAWSON','데리야키 타르타르 가라아게 도시락','おかズドン！照りタル鶏唐揚弁当',667,'meal','https://www.lawson.co.jp/recommend/original/detail/1535186_1996.html','편의점 포장 · 내추럴 로손 제외'],
 ['MINISTOP','치킨가스 달걀 덮밥','親子チキンカツ重',537,'meal','https://www.ministop.co.jp/syohin/products/detail054631.html','편의점 포장 단품 · 표시가 537.84엔, 2026년 12월 22일 출시'],
 ['7-ELEVEN','하마다 카레 도시락','浜田カレー',645,'meal','https://www.sej.co.jp/products/a/item/042990/','편의점 포장 단품 · 표시가 645.84엔, 2026년 12월 31일부터 순차 출시'],

 // Restaurants. The published single order is the comparison unit, not a set upgrade.
 ['すき家','규동 보통','牛丼 並盛',480,'meal','https://www.sukiya.jp/menu/in/gyudon/100100/','매장 기준 · 22시~다음 날 5시 심야 7% 추가'],
 ['松屋','소고기 덮밥 보통','牛めし 並盛',480,'meal','https://www.matsuyafoods.co.jp/matsuya/menu/gyumeshi/gyumeshi_hp_261013.html','매장 이용 시 미소국 제공'],
 ['吉野家','규동 보통','牛丼 並盛',498,'meal','https://www.yoshinoya.com/menu/gyudon/gyu-don/','매장 기준 · 포장 489엔'],
 ['なか卯','닭고기 달걀 덮밥 보통','親子丼 並盛',480,'meal','https://www.nakau.co.jp/jp/menu/detail/in/4818.html','매장 기준 · 밥 곱빼기 별도'],
 ['かつや','돈가스 덮밥 우메','カツ丼(梅)',682,'meal','https://www.arclandservice.co.jp/katsuya/menu/','매장 기준 · 우메 단품'],
 ['やよい軒','돼지고기 생강구이 정식','しょうが焼定食',890,'meal','https://www.yayoiken.com/menu_list/view/13/672','도쿄 메뉴 · 기본 밥 기준'],
 ['丸亀製麺','가케우동 보통','かけうどん 並',390,'meal','https://jp.marugame.com/menu/udon/kake/','매장 기준 · 튀김 등 추가 전'],
 ['はなまるうどん','가케우동 소','かけ 小',360,'meal','https://www.hanamaruudon.com/menu/02_6.html','소 사이즈 · 포장 용기 50엔 별도'],
 ['餃子の王将','군만두 6개 · 동부','餃子（1人前：6個）',363,'meal','https://www.ohsho.co.jp/menu/east/post.html','홋카이도·도호쿠·간토·고신에쓰 매장 단품 · 포장 356엔'],
 ['餃子の王将','군만두 6개 · 서부','餃子（1人前：6個）',341,'meal','https://www.ohsho.co.jp/menu/west/post_374.html','호쿠리쿠·도카이·간사이·시코쿠·오카야마·돗토리 매장 단품 · 포장 334엔'],
 ['餃子の王将','군만두 6개 · 남부','餃子（1人前：6個）',341,'meal','https://www.ohsho.co.jp/menu/south/post_412.html','히로시마·야마구치·규슈 매장 단품 · 포장 334엔'],
 ['日高屋','중화소바','中華そば',420,'meal','https://hidakaya.hiday.co.jp/hits/ja/menu/1/detail/1.html','기본 한 그릇 · 추가 토핑 별도'],
 ['モスバーガー','피시버거','フィッシュバーガー',430,'meal','https://www.mos.jp/menu/detail/nutrition/?menu_id=010005','버거 단품 · 세트 제외'],
 ['マクドナルド','햄버거','ハンバーガー',190,'meal','https://www.mcdonalds.co.jp/products/1010/','190엔부터 · 단품, 일부 지점 및 배달가 상이'],
 ['サイゼリヤ','밀라노풍 도리아','ミラノ風ドリア',320,'meal','https://www.saizeriya.co.jp/menu-popular/2101/','320엔부터 · 단품, 지점별 상이'],
 ['ゼッテリア','젯핀 치즈버거','絶品チーズバーガー',590,'meal','https://www.zetteria.jp/menu/zeppin010001.html','590엔부터 · 버거 단품, 세트 제외'],
 ['ケンタッキーフライドチキン','치킨 필레 버거','チキンフィレバーガー',440,'meal','https://japan.kfc.co.jp/news_release/8119','2026년 2월 공지 매장 단품가 · 주문 전 확인'],
 ['ミスタードーナツ','시루소바','汁そば',396,'meal','https://www.misterdonut.jp/m_menu/yamucha/y01.html','매장 이용 · 딤섬 메뉴 취급점 한정']
].map(([brand,name,ja,yen,group,url,note])=>({brand,name,ja,yen,group,url,note,checked:'2026-12-31'}));

// A matching chain does not establish a regional menu price. The city keys are
// GEO.plots[].city (e.g. Omiya belongs to Saitama). Unknown cities fail closed
// for region-limited items. Other listings are still estimates, not inventory.
window.priceApplies=(()=>{
 const tohoku='아오모리 모리오카 센다이 아키타 야마가타 고리야마';
 const kanto='미토 우쓰노미야 다카사키 사이타마 지바 도쿄 요코하마';
 const koshinetsu='고후 나가노 니가타';
 const northEast=tohoku+' '+kanto+' '+koshinetsu;
 const kansai='오쓰 교토 오사카 고베 나라 와카야마';
 const west='도야마 가나자와 후쿠이 시즈오카 나고야 기후 욧카이치 '+kansai;
 const chugokuShikoku='돗토리 마쓰에 오카야마 히로시마 시모노세키 도쿠시마 다카마쓰 마쓰야마 고치';
 const coverage=new Map([
  ['https://www.family.co.jp/goods/obento/0736466.html',new Set(kansai.split(' '))],
  ['https://www.family.co.jp/goods/obento/0737043.html',new Set(chugokuShikoku.split(' '))],
  ['https://www.sej.co.jp/products/a/item/041909',new Set((northEast+' '+west+' 마쓰에 히로시마 시모노세키 후쿠오카 사가 나가사키 구마모토 오이타 나하').split(' '))],
  ['https://www.ohsho.co.jp/menu/east/post.html',new Set(('삿포로 '+northEast).split(' '))],
  ['https://www.ohsho.co.jp/menu/west/post_374.html',new Set((west+' 오카야마 돗토리 도쿠시마 다카마쓰 마쓰야마 고치').split(' '))],
  ['https://www.ohsho.co.jp/menu/south/post_412.html',new Set('히로시마 시모노세키 후쿠오카 사가 나가사키 구마모토 오이타 미야자키 가고시마'.split(' '))],
  ['https://www.yayoiken.com/menu_list/view/13/672',new Set(['도쿄'])]
 ]);
 return (product,plot)=>{
  if(!product||!plot)return false;
  if(product.url==='https://www.lawson.co.jp/recommend/original/detail/1534955_1996.html')return !!plot.city&&plot.city!=='나하';
  const cities=coverage.get(product.url);
  return !cities||cities.has(plot.city);
 };
})();
