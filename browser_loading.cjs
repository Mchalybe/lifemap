const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs')
const path=require('node:path').resolve(__dirname,'docs/index.html')
const url=process.argv[2]||require('node:url').pathToFileURL(path).href
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const mode of ['slow','missing','critical','graph','stay']){
 const ctx=await b.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>errors.push(e.name))
 if(!process.argv[2])await p.route('https://**',r=>r.abort())
 let release,requests=0,failed=true
 const hold=new Promise(done=>release=done)
 const hit=sel=>p.locator(sel).first().tap()
 const wait=sel=>p.locator(sel).first().waitFor()
 if(mode==='slow')await p.route('**/feed.js',async r=>{await hold;await r.continue()})
 if(mode==='missing')await p.route('**/feed.js',r=>r.abort(),{times:1})
 if(mode==='critical')await p.route('**/app.js',r=>r.abort(),{times:1})
 if(mode==='graph'||mode==='stay'){
  await p.route('**/net/*.js',async r=>{
   requests++;if(failed){await hold;await r.abort()}
   else await r.continue()
  })
 }
 await p.goto(url,{waitUntil:'commit'})
 if(mode==='slow'){
  await wait('#loadNotice[data-state=waiting]')
  assert.equal(await p.locator('#loadNotice a').count(),2)
  assert(await p.locator('#loadNotice').evaluate(el=>el.scrollWidth<=el.clientWidth))
  release()
 }
 await p.waitForLoadState('domcontentloaded')
 if(mode==='missing'||mode==='critical'){
  await wait('#loadNotice[data-state='+(mode==='missing'?'missing':'failed')+']')
  for(const s of ['stations.html','measurements.html'])assert.equal(await p.locator('#loadNotice a[href="'+s+'"]').count(),1)
  assert(await p.locator('#loadNotice').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await Promise.all([p.waitForEvent('domcontentloaded'),hit('#loadNotice .loadActions button')])
 }
 await p.locator('#loadNotice').waitFor({state:'detached'})
 if(await p.locator('#amPlanner').isVisible())await hit('#amPlanner')
 await wait('#translated')
 if(mode==='graph'||mode==='stay'){
  await p.locator('#search').fill('니시신주쿠')
  await hit('#matches button')
  if(mode==='graph')await hit('.startCompare')
  else{
   if(!await p.locator('[data-stay="0"]').isVisible())await hit('details.kit:has([data-stay="0"]) summary')
   await hit('[data-stay="0"]')
   await hit('[data-hotel]')
  }
  const status=mode==='graph'?'#waitWalk':'#stayMessage'
  await p.locator(status).filter({hasText:'늦어지고'}).waitFor()
  release()
  await wait(mode==='graph'?'#walkRetry':'#retryStay');failed=false;await hit(mode==='graph'?'#walkRetry':'#retryStay')
  await wait(mode==='graph'?'#walkRanks button':'#stayRoute')
  assert(requests>=2)
 }
 console.log(mode,'pass',errors)
 assert.deepEqual(errors,[])
 await ctx.close()
 }
}finally{await b.close()}
})()
