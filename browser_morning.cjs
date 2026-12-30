// Install playwright-core locally and Chrome, then run node browser_morning.cjs [https://mchalybe.github.io/lifemap/]
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,'docs/index.html')).href;

async function check(browser, width, height, keyboard) {
 const page=await browser.newPage({viewport:{width,height},hasTouch:!keyboard,reducedMotion:'reduce'});
 const errors=[];
 let requests=0;
 page.on('pageerror',e=>errors.push(e.message.slice(0,90)));
 page.on('request',r=>{
  if(/grk_|AIza|[?&](?:key|token|api_key)=/.test(r.url())||r.headers().authorization) requests++;
 });
 if(!process.argv[2])await page.route('https://**',r=>r.abort());
 page.setDefaultTimeout(20000);
 const el=sel=>page.locator(sel).first();
 async function press(sel) {
  const item=el(sel);
  await item.waitFor({state:'visible'});
  assert(await item.isEnabled(),sel+' disabled');
  if(keyboard) {
   await item.focus();
   assert(await item.evaluate(e=>e===document.activeElement),sel+' focus');
   await page.keyboard.press('Enter');
  } else await item.tap();
 }
 async function layout() {
  const faults=await page.evaluate(()=>{
   const issues=[];
   if(document.body.scrollWidth>innerWidth)issues.push('body overflow');
   for(const e of document.querySelectorAll('#morning button,#morning h1,#amAnswer,#amCite')) {
    const r=e.getBoundingClientRect(),id=e.id||e.textContent.slice(0,16);
    if(!r.height)continue;
    if(r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2)issues.push('overflow '+id);
    if(e.tagName==='BUTTON'&&(!e.textContent.trim()||r.height<44))issues.push('small or unlabeled '+id);
   }
   return issues;
  });
  assert.deepEqual(faults,[]);
 }
 try {
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.fonts.ready);
  await el('#amPlanner').waitFor({state:'attached'});
  await layout();
  await page.evaluate(()=>document.querySelector('#morning img').decode());
  if(process.env.LIFEMAP_CAPTURE==='yes')await page.screenshot({path:path.resolve(__dirname,'proof','morning'+width+'.png')});
  for(const sel of ['#amRoute','#amKeep']) {
   const box=await el(sel).boundingBox();
   assert(box&&box.y>=0&&box.y+box.height<=height,sel+' not in first viewport at '+width);
  }
  const initial=await el('#amAnswer').innerText();
  const label=await el('#amKeep').innerText();
  for(const key of ['bean','price']) {
   const sel='[data-am="'+key+'"]';
   await press(sel);
   await page.waitForFunction(k=>document.querySelector('[data-am="'+k+'"]').getAttribute('aria-pressed')==='true',key);
   assert.equal(await page.locator('.amSwitch [aria-pressed=true]').count(),1);
   const answer=await el('#amAnswer').innerText();
   if(key==='bean')assert.notEqual(answer,initial);
   if(key==='price')assert.equal(answer,initial);
   await layout();
  }
  await press('#amRoute');
  await el('#stage.full').waitFor();
  await press('#expand');
  await el('#stage:not(.full)').waitFor({state:'attached'});
  await el('#morning').waitFor();
  await press('#amKeep');
  await el('dialog[open] #amSave').waitFor();
  await press('#amSave');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(original=>{
   const btn=document.querySelector('#amKeep');
   return btn&&(btn.getAttribute('aria-pressed')==='true'||btn.innerText.trim()!==original||
    !!document.querySelector('#amSaved:not([hidden])'));
  },label);
  await layout();
  const saved=await el('#amKeep').innerText();
  await press('#amPlanner');
  await el('#portal #pickBrand').waitFor();
  await el('#search').waitFor();
  await press('#instantTabs [data-aisle="1"]');
  assert.equal(await el('#instantTabs [data-aisle="1"]').getAttribute('aria-pressed'),'true');
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  assert.equal(requests,0);
  console.log(width,height,keyboard?'keyboard':'touch','ok',saved);
 } catch(e) {
  console.error(e.message.slice(0,240));
  console.error(width,errors,requests,await el('#amKeep').textContent().catch(()=>'missing'));
  throw e;
 } finally { await page.close(); }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const dims of [[320,568,false],[390,844,false],[1366,768,true]])await check(browser,...dims);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,210));process.exitCode=1});
