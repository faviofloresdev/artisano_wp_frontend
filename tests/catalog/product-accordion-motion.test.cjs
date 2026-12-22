const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Product disclosures animate open/closed, tolerate rapid clicks, retain viewport and support keyboard/reduced motion/no JS',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}/arepa-queso`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  await page.waitForSelector('[data-information=ingredients]');assert.ok(await page.evaluate(()=>CSS.supports('interpolate-size','allow-keywords')));
  await page.$eval('[data-information=ingredients] summary',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  const sample=()=>page.$eval('[data-information=ingredients]',async e=>{const start=scrollY,heights=[];e.querySelector('summary').click();await new Promise(resolve=>{const begin=performance.now();function frame(now){heights.push(e.getBoundingClientRect().height);if(now-begin<450)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});return{heights,scrollStart:start,scrollEnd:scrollY,open:e.open};});
  const opened=await sample(),closed=await sample();assert.equal(opened.open,true);assert.equal(closed.open,false);
  for(const s of [opened,closed]){const min=Math.min(...s.heights),max=Math.max(...s.heights);assert.ok(max-min>20);assert.ok(s.heights.some(h=>h>min+2&&h<max-2),'Real intermediate heights in both directions');assert.ok(Math.abs(s.scrollEnd-s.scrollStart)<2,'Disclosure never scrolls the page');}
  await page.$eval('[data-information=ingredients]',async e=>{e.querySelector('summary').click();await new Promise(r=>setTimeout(r,60));e.querySelector('summary').click();});
  await page.waitForFunction(()=>{const e=document.querySelector('[data-information=ingredients]');return !e.open&&e.getBoundingClientRect().height<=e.querySelector('summary').getBoundingClientRect().height+1;});
  await page.focus('[data-information=allergens] summary');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-information=allergens]',e=>e.open),true);await page.keyboard.press('Enter');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);assert.equal(await page.$eval('[data-information=ingredients]',e=>getComputedStyle(e,'::details-content').transitionDuration),'0s');
  await page.setJavaScriptEnabled(false);await page.reload({waitUntil:'networkidle0'});await page.focus('[data-information=ingredients] summary');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-information=ingredients]',e=>e.open),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }}finally{await browser.close();}
});
