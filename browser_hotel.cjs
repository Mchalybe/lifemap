const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('url').pathToFileURL(require('path').resolve('docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,1366]){
  const page=await browser.newPage({viewport:{width,height:width===320?568:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(14000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,100)));
  page.on('request',r=>{if(/grk_|AIza|[?&](?:key|token|api_key)=/.test(r.url())||r.headers().authorization)errors.push('unexpected request')});
  if(!process.argv[2])await page.route('https://**',r=>r.abort());
  const check=async id=>{
   if(process.env.LIFEMAP_PREVIEW)await page.screenshot({path:'../'+id+width+'.png'});
   assert.deepEqual(errors,[]);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(!modal.open||modal.scrollWidth<=modal.clientWidth+1)),id+' overflow '+width);
  };
  await page.goto(url+'?plan=stay');
  const A='[data-hotel-pick="0"]',B='[data-hotel-pick="1"]';
  await check('newbudget');
  await page.click(A);
  await check('choose');
  await page.fill('#hpQuery','35.1234, 139.0000');
  await page.click('[data-pick-row="0"]');
  assert.match(await page.innerText('#hpStatus'),/2km/);
  await page.fill('#hpQuery','');
  if(width===320&&!process.argv[2]){
   await page.route('**/net/*.js',r=>r.abort(),{times:1});
   await page.click('[data-pick-row="0"]');
   await page.click('#hpStatus button');
  }else await page.click('[data-pick-row="0"]');
  await page.waitForSelector('#hp',{state:'hidden'});
  assert(!await page.isVisible('[data-stay=minutes][data-side="0"]'));
  await page.click(B);
  await page.click('#hpMapBtn');
  await page.click('#hpUse');
  await page.waitForSelector('#hp',{state:'hidden'});
  if(await page.isVisible('#sbUseOffers'))await page.click('#sbUseOffers');
  await check('direct');
  await page.locator('#sbStops [data-shop][data-side="0"]').first().click();
  await page.waitForSelector('#hpHours .storeTime',{state:'attached'});
  await check('hotelwalk');
  assert(await page.locator('#hp .leaflet-overlay-pane path').count()>=3);
  await page.keyboard.press('Escape');
  await page.click(B);
  await page.click('#hpClear');
  assert(await page.isVisible('[data-stay=minutes][data-side="1"]'));
  await page.selectOption('[data-stay=stations][data-side="0"]','오쓰');
  await page.selectOption('[data-stay=stations][data-side="1"]','마쓰에');
  for(const i of [0,1]){
   await page.fill('[data-stay=rates][data-side="'+i+'"]','10000');
   await page.fill('[data-stay=minutes][data-side="'+i+'"]','5');
  }
  await page.click('#sbUseOffers');
  await check('replaced');
  assert.doesNotMatch(await page.innerText('#sbResult'),/보류|미확인/);
  await page.click('#sbUndoOffers');
  assert.match(await page.innerText('#sbResult'),/보류|미확인/);
  await page.close();console.log(width,'direct and alternatives OK');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
