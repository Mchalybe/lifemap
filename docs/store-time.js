// Inputs are Japan-local calendar values. UTC operations below only handle calendar arithmetic.
const storeTime=(()=>{
 const overrides=new Map([
  ['node/992577004',{
   h:'Mo-Sa 07:30-21:00; PH 08:00-20:00; Su off',
   url:'https://shop.doutor.co.jp/doutor/spot/detail?code=1010120',
   label:'월~토 07:30~21:00 · 공휴일 08:00~20:00 · 매주 일요일 휴무'
  }],
  ['node/5225709525',{
   h:'07:00-21:00',url:'https://shop.tullys.co.jp/detail/1000875',
   label:'평상시 07:00~21:00 · 이번 주 일정은 매장 공지 확인'
  }],
  ['node/3611686644',{
   h:'07:00-22:30',url:'https://store.starbucks.co.jp/detail-301/',
   label:'평상시 07:00~22:30',
   exceptions:new Map([
    ['2026-12-31','07:00-22:00'],['2027-01-01','08:00-22:00'],
    ['2027-01-02','08:00-22:30'],['2027-01-03','08:00-22:30']
   ])
  }]
 ]);
 // Japan Cabinet Office, including substitute and citizens' holidays.
 // https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
 const holidays=new Set([
  ...'01-01 01-12 02-11 02-23 03-20 04-29 05-03 05-04 05-05 05-06 07-20 08-11 09-21 09-22 09-23 10-12 11-03 11-23'.split(' ').map(d=>'2026-'+d),
  ...'01-01 01-11 02-11 02-23 03-21 03-22 04-29 05-03 05-04 05-05 07-19 08-11 09-20 09-23 10-11 11-03 11-23'.split(' ').map(d=>'2027-'+d)
 ]);
 function lookup(s){
  const ref=s?.ref,rec=overrides.get(ref);
  if(rec)return {h:rec.h,url:rec.url,stamp:'2026-12-31',source:'공식 매장'};
  const valid=/^(?:node|way|relation)\/[1-9]\d*$/.test(ref);
  const row=valid&&window.mealHours?.[ref];
  const h=row?.[0]||s?.h;
  return {h:typeof h==='string'?h.trim():'',url:valid?'https://www.openstreetmap.org/'+ref:'',
   stamp:row?.[1]||(h?'2026-12-29':''),source:'OpenStreetMap'};
 }
 const names=['Su','Mo','Tu','We','Th','Fr','Sa'];
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
 // Accept only a complete, unambiguous subset of opening_hours. Reject comments,
 // calendar expressions and open-ended ranges instead of guessing from fragments.
 function parse(h){
  if(h==='24/7')h='00:00-24:00';
  if(!h||h.length>512)return null;
  const rules=[];
  // Some shops use a service-day clock (e.g. 26:00 for 02:00 the next day).
  for(const part of h.replace(/(\d),\s*(?=[A-Z])/g,'$1;').split(';')){
   const m=part.trim().replace(/\s*,\s*/g,',').match(/^(?:([A-Za-z,-]+)\s+)?(off|closed|[\d:,-]+)$/);
   if(!m)return null;
   const days=new Set(),spans=[];
   for(const tag of (m[1]||'Mo-Su').split(',')){
    if(tag==='PH'){days.add('PH');continue}
    const range=tag.split('-'),a=names.indexOf(range[0]),b=names.indexOf(range.at(-1));
    if(a<0||b<0||range.length>2)return null;
    for(let i=a;;i=(i+1)%7){days.add(i);if(i===b)break}
   }
   if(!['off','closed'].includes(m[2]))for(const span of m[2].split(',')){
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2\d|3\d|4[0-7]):[0-5]\d$/.test(span))return null;
    const [a,b]=span.split('-').map(minutes);
    if(a===b||b-a>1440)return null;
    spans.push([a,b<a?b+1440:b]);
   }
   rules.push({days,spans});
  }
  return rules;
 }
 function schedule(info,rec,date){
  const exception=rec?.exceptions?.get(date);
  if(!exception&&/-(?:12-3[01]|01-0[123])$/.test(date))return {state:'special'};
  if(!/^202[67]-/.test(date))return {state:'unknown'};
  const rules=parse(exception||info.h);
  if(!rules)return {state:'unknown'};
  const day=new Date(date+'T00:00:00Z').getUTCDay();
  const holiday=holidays.has(date);
  if(holiday&&!rec&&info.h!=='24/7'&&!rules.some(r=>r.days.has('PH')))return {state:'special'};
  // Explicit PH hours supersede regular weekday hours. The official Doutor notice
  // closes every Sunday, including a Sunday which is itself a national holiday.
  const byHoliday=holiday?rules.filter(r=>r.days.has('PH')):[];
  const active=byHoliday.length&&!(rec&&day===0)?byHoliday:rules.filter(r=>r.days.has(day));
  if(active.length>1&&!rec)return {state:'unknown'};
  return {spans:active.at(-1)?.spans||[],closed:!!active.length&&!active.at(-1).spans.length,
   holiday,exception};
 }
 function check(s,date,time){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return 'unknown';
  const stamp=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==date)return 'unknown';
  const info=lookup(s),rec=overrides.get(s?.ref),t=minutes(time);
  const today=schedule(info,rec,date);
  if(today.state)return today.state;
  if(today.closed)return 'out';
  if(today.spans.some(([a,b])=>a<=t&&t<b))return 'in';
  // A shift starting yesterday may remain open today; closing time is exclusive.
  if(parse(info.h)?.some(rule=>rule.spans.some(([,b])=>b>1440+t))){
   const yesterday=schedule(info,rec,new Date(stamp-86400000).toISOString().slice(0,10));
   if(yesterday.state)return yesterday.state;
   if(yesterday.spans.some(([,b])=>b>1440+t))return 'in';
  }
  return 'out';
 }
 function summary(s,date,time){
  const info=lookup(s),rec=overrides.get(s?.ref),state=check(s,date,time);
  const exception=rec?.exceptions?.get(date);
  const label={in:'예정 시각은 영업시간 안이에요',out:'예정 시각은 영업시간 밖이에요',
   special:'연휴·공휴일 시간은 별도 확인이 필요해요',unknown:'예정 시각의 영업 여부를 확인해 주세요'}[state];
  const hours=exception?'특별 영업 '+exception.replace('-','~'):rec?.label||info.h||'영업시간 미등록';
  return '<div class="storeTime" data-open-state="'+state+'"><b>'+label+'</b>'+
   '<small>'+esc(hours)+' · 일본 시간</small><small>'+
   (info.url?link(info.url,info.source)+' ':'')+esc(info.stamp)+' · 임시 휴무는 방문 전 확인하세요.</small></div>';
 }
 return {lookup,check,summary};
})();
