const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('url').pathToFileURL(require('path').resolve('docs/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,1366]){
  const page=await browser.newPage({viewport:{width,height:width===320?568:860},reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,80)));
  page.on('request',r=>{if(/grk_|AIza|[?&](?:key|token|api_key)=/.test(r.url())||r.headers().authorization)errors.push('unexpected request')});
  if(!process.argv[2])await page.route('https://**',r=>r.abort());
  const check=async id=>{
   if(process.env.LIFEMAP_PREVIEW)await page.screenshot({path:'../'+id+width+'.png'});
   assert.deepEqual(errors,[]);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow at '+width);
  };
  await page.goto(url);
  await check('home');
  await page.click('#planOpen');
  await check('budget');
  assert(!await page.isVisible('#morning'));
  await page.selectOption('[data-stay=nights]','4');
  await page.fill('[data-stay=rates][data-side="0"]','8300');
  await page.fill('[data-stay=minutes][data-side="0"]','8');
  assert.equal(await page.evaluate(()=>stayRead().rates[0]),8300);
  await page.locator('#sbStops [data-shop]').first().click();
  await page.fill('#visitDate','2027-01-17');
  await page.fill('#visitTime','10:00');
  await check('visit');
  assert.equal(await page.locator('#visit .storeTime').first().getAttribute('data-open-state'),'out');
  await page.fill('#visitDate','2027-01-18');
  assert.equal(await page.locator('#visit .storeTime').first().getAttribute('data-open-state'),'in');
  assert(await page.isVisible('#visit .storeTime'));
  await page.keyboard.press('Escape');
  await page.click('#profileTab');
  await check('group');
  await page.selectOption('#rpPeople','2');
  for(const i of [0,1]){
   await page.locator('#rpTabs button').nth(i).click();
   await page.fill('#rpSearch',i?'압축팩':'커피');
   await page.locator('#rpProducts [data-do=toggle][aria-pressed=false]').first().click();
  }
  await page.click('[data-do=save]');
  await page.click('[data-do=pair]');
  await check('pair');
  const state=await page.evaluate(()=>stayRead());
  assert.equal(state.party,2);
  if(state.stations[0]!=='오카치마치')assert.equal(state.rates[0],null);
  await page.selectOption('[data-stay=stations][data-side="0"]',state.stations[0]==='우에노'?'오카치마치':'우에노');
  assert.equal(await page.inputValue('[data-stay=minutes][data-side="0"]'),'');
  await page.goto(url+'?plan=group');
  await page.reload();
  assert.equal(await page.inputValue('#rpPeople'),'2');
  await page.click('[data-do=basket]');
  await page.click('#amPlanner');
  assert(!await page.isVisible('#travelPlan'));
  await page.click('#amHome');
  assert(await page.isVisible('#morning'));
  await check('back');
  await page.close();
  console.log(width,'OK');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
