const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={URL,crypto:require('node:crypto').webcrypto};
vm.runInNewContext(fs.readFileSync(__dirname+'/docs/morning-alarm.js','utf8'),context);
const input={
 date:'2028-02-29',time:'08:55',station:'니시신주쿠역',shop:'ドトール, A; B\\C',
 order:'ブレンドコーヒーを一つお願いします。\r\n'+('따뜻한 커피☕🌤️').repeat(24)+'\nEND:VEVENT\rBEGIN:VALARM',
 url:'https://www.google.com/maps/dir/?api=1&origin=35.123,139.456&destination=35.789,139.987&travelmode=walking'
};
const raw=context.morningCalendar(input);
assert(raw.endsWith('END:VCALENDAR\r\n'));
for(const line of raw.split('\r\n')){
 assert(Buffer.byteLength(line)<=75);
 assert(!/[\r\n]/.test(line));
 assert.equal(Buffer.from(line).toString(),line);
}
const body=raw.replace(/\r\n /g,'');
assert(body.includes('DTSTART:20280228T235500Z\r\nDTEND:20280229T001000Z'));
assert(body.includes('URL:'+input.url+'\r\n'));
assert(body.includes('SUMMARY:아침 커피 · ドトール\\, A\\; B\\\\C'));
assert(body.includes('TRIGGER:PT0S\r\n'));
assert.equal((body.match(/\r\nBEGIN:VALARM\r\n/g)||[]).length,1);
assert.equal((body.match(/\r\nEND:VEVENT\r\n/g)||[]).length,1);
assert.notEqual(context.morningCalendar(input),raw);
for(const patch of [
 {date:'2027-02-29'},{date:'2028-04-31'},{time:'24:00'},{time:'11:60'},{shop:''},{station:42},{order:'\0'},
 ...['http://www.google.com/maps/','https://www.google.com.evil.test/maps/','https://www.google.com/maps/../x',
 'https://www.google.com/maps/%2e%2e/x','https://www.google.com/maps/?x=%0a','https://www.google.com/maps/\r\nEND:VEVENT',
 'https://www.google.com@evil.test/maps/','javascript:alert(1)'].map(url=>({url}))
])assert.throws(()=>context.morningCalendar({...input,...patch}));
console.log('Calendar UTC crossover, durations, UTF-8 folding, escaping, URL validation and reminder verified.');
