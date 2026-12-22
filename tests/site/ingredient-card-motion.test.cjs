const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Ingredient cards enter individually with stagger, retain layout and stay visible after reading',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),evidence=[],out=path.resolve('../../tmp/ingredient_card_motion_2026-12-06');await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [390,1440]){
  await page.setViewport({width,height:800});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'ingredientes':'ingredients'}`,{waitUntil:'networkidle0'});await page.waitForSelector('[data-ingredient-reveal=true]');
  assert.equal(await page.$$eval('[data-ingredient-reveal]',es=>es.length),8);
  const initial=await page.$$eval('[data-ingredient-reveal]',es=>es.map(e=>({top:e.getBoundingClientRect().top,opacity:getComputedStyle(e).opacity,visible:e.dataset.ingredientVisible})));
  assert.ok(initial.some(e=>e.top>800&&e.opacity==='0'&&e.visible==='false'));
  const height=await page.evaluate(()=>document.documentElement.scrollHeight);
  await page.$eval('[data-ingredient-reveal]',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-180,behavior:'instant'}));
  const y=await page.evaluate(()=>scrollY);
  await page.waitForFunction(()=>document.querySelector('[data-ingredient-visible=true]'));
  const phase=await page.$$eval('[data-ingredient-visible=true]',es=>es.map(e=>({opacity:Number(getComputedStyle(e).opacity),transform:getComputedStyle(e).transform,delay:getComputedStyle(e).transitionDelay})));
  assert.ok(phase.some(e=>e.opacity<1&&e.transform!=='none'),'Visible cards should still be entering');assert.ok(new Set(phase.map(e=>e.delay)).size>1,'Cards entering together need separate delays');
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-ingredient-visible=true]')].every(e=>Number(getComputedStyle(e).opacity)>.99));assert.equal(await page.evaluate(()=>scrollY),y);
  for(const card of await page.$$('[data-ingredient-reveal]')){await card.evaluate(e=>e.scrollIntoView({behavior:'instant',block:'center'}));await page.waitForFunction(id=>Number(getComputedStyle(document.getElementById(id)).opacity)>.99,{},await card.evaluate(e=>e.id));}
  assert.equal(await page.$$eval('[data-ingredient-visible=true]',es=>es.length),8);assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),height);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));assert.ok(await page.$$eval('[data-ingredient-reveal]',es=>es.every(e=>Number(getComputedStyle(e).opacity)>.99)));
  await page.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});await page.screenshot({path:path.join(out,`ingredientes-${locale}-${width}.png`),fullPage:true});evidence.push({locale,width,phase});
 }
 await fs.writeFile(path.join(out,'motion-evidence.json'),JSON.stringify(evidence,null,2));
 }finally{await browser.close();}
});

test('Reduced motion, changed preference and disabled JavaScript keep all ingredient cards readable',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage();await page.setViewport({width:390,height:800});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.goto('http://127.0.0.1:3000/es/ingredientes',{waitUntil:'networkidle0'});assert.equal(await page.$$eval('#ingredient-overview section',es=>es.length),8);assert.ok(await page.$$eval('#ingredient-overview section',es=>es.every(e=>getComputedStyle(e).opacity==='1'&&getComputedStyle(e).transform==='none')));
 await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('[data-ingredient-visible=false]');await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.waitForFunction(()=>[...document.querySelectorAll('#ingredient-overview section')].every(e=>getComputedStyle(e).opacity==='1'&&getComputedStyle(e).transform==='none'));
 const nojs=await browser.newPage();await nojs.setJavaScriptEnabled(false);await nojs.goto('http://127.0.0.1:3000/es/ingredientes',{waitUntil:'networkidle0'});assert.equal(await nojs.$$eval('#ingredient-overview section',es=>es.length),8);assert.ok(await nojs.$$eval('#ingredient-overview section',es=>es.every(e=>getComputedStyle(e).opacity==='1')));assert.equal(await nojs.$$eval('[data-ingredient-reveal]',es=>es.length),0);
 }finally{await browser.close();}
});
