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
  const date=await page.getAttribute('#sbCheckin','min');
  await page.fill('#sbCheckin',date);
  await page.locator('#sbCheckin').blur();
  await check('dates');
  await page.click('[data-hotel-pick="0"]');
  await page.click('[data-pick-row="0"]');
  await page.click('[data-quote="0"]');
  await check('quote');
  const u=new URL(await page.locator('.roomSources a').first().getAttribute('href'));
  assert.equal(u.hostname,'www.booking.com');
  assert.equal(u.searchParams.get('checkin'),date);
  assert.equal(u.searchParams.get('checkout'),await page.inputValue('#sbCheckout'));
  assert.equal(u.searchParams.get('group_adults'),'2');
  assert(!/[0-9]{2}\.\d{4}/.test(u.searchParams.get('ss')));
  await page.fill('#quoteYen','₩300,000');
  await page.click('#roomQuote button');
  assert(await page.isVisible('#roomQuote'));
  await page.fill('#quoteYen','￥30,001');
  await page.click('#roomQuote button');
  assert.equal(await page.inputValue('[data-stay=rates][data-side="0"]'),'30001');
  assert.equal(await page.inputValue('[data-rate-mode="0"]'),'total');
  await page.selectOption('[data-stay=party]','3');
  assert(await page.isVisible('[data-rate-confirm="0"]'));
  await page.click('[data-rate-confirm="0"]');
  assert(!await page.isVisible('[data-rate-confirm="0"]'));
  const src=page.locator('#sbItems [data-more=src0]');
  await src.locator('summary').first().click();
  await src.locator('.stockCheck summary').first().click();
  assert(await src.locator('[data-stock-name]').first().isVisible());
  await check('stock');
  await page.click('#profileTab');
  await page.fill('#rpSearch','압축팩');
  await page.locator('#rpProducts .stockCheck summary').first().click();
  assert.match(await page.locator('#rpProducts [data-stock-jan]').first().innerText(),/^\d{13}$/);
  await check('jan');
  await page.close();console.log(width,'quotes, dates, stock, JAN OK');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
