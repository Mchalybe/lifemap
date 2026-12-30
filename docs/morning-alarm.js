// One local calendar file. The visitor's calendar decides whether alerts are enabled.
function morningCalendar({date,time,shop,station,url,order}){
 const invalid=()=>{throw new Error('날짜와 시간, 매장 정보와 길찾기 주소를 확인해 주세요.')};
 if(![date,time,shop,station,url,order].every(v=>typeof v==='string'))invalid();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))invalid();
 const [year,month,day]=date.split('-').map(Number);
 if(year<2000||year>9998||new Date(Date.UTC(year,month-1,day)).toISOString().slice(0,10)!==date)invalid();
 // UTC instants preserve Tokyo local time even when imported before the trip.
 const start=Date.parse(date+'T'+time+':00+09:00');
 if(!Number.isFinite(start))invalid();
 if(!shop.trim()||!station.trim()||shop.length>300||station.length>300||order.length>3000)invalid();
 if([shop,station,order].some(v=>/[\x00-\x09\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(v)))invalid();
 if(url.length>2048||!url.startsWith('https://www.google.com/maps/')||/[\s\\\x00-\x1f\x7f]|%(?:0[ad]|5c)/i.test(url))invalid();
 const maps=new URL(url);
 if(maps.origin!=='https://www.google.com'||!maps.pathname.startsWith('/maps/'))invalid();
 const stamp=ms=>new Date(ms).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z';
 const escapeText=s=>s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
 // RFC 5545 limits each physical line to 75 octets including a continuation space.
 function fold(line){
  let width=0,result='';
  for(const char of line){
   const cp=char.codePointAt(0);
   const bytes=cp<128?1:cp<2048?2:cp<65536?3:4;
   if(width+bytes>75){result+='\r\n ';width=1}
   result+=char;width+=bytes;
  }
  return result;
 }
 const uid=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 const title=escapeText('아침 커피 · '+shop.trim());
 const details=['일본 현지 시간 '+time,station.trim()+' → '+shop.trim(),order.trim(),maps.href].filter(Boolean).join('\n');
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LifeMap//Morning Coffee//KO','CALSCALE:GREGORIAN',
  'BEGIN:VEVENT','UID:'+uid+'@mchalybe.github.io','DTSTAMP:'+stamp(Date.now()),
  'DTSTART:'+stamp(start),'DTEND:'+stamp(start+15*60000),'SUMMARY:'+title,
  'LOCATION:'+escapeText(shop.trim()+' · '+station.trim()),'DESCRIPTION:'+escapeText(details),
  'URL:'+maps.href,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+title,
  'END:VALARM','END:VEVENT','END:VCALENDAR',''
 ].map(fold).join('\r\n');
}
function downloadMorningAlarm(options){
 const contents=morningCalendar(options);
 if(!URL.createObjectURL)throw new Error('이 브라우저에서 일정 파일을 저장할 수 없어요.');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([contents],{type:'text/calendar;charset=utf-8'}));
 link.download='LifeMap-'+options.date+'-'+options.time.replace(':','')+'.ics';
 link.hidden=true;
 document.body.append(link);
 try{link.click()}finally{
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }
 return true;
}
