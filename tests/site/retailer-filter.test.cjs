const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Retailer logos from Strapi: both selectable, sample assortment, AND search, reset, keyboard and stable viewport',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/retailers_2026-12-06');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});await page.waitForSelector('[data-retailer-code=seed-to-table]');
  const seed=await page.$('[data-retailer-code=seed-to-table]');assert.equal(await seed.evaluate(e=>e.disabled),false);assert.ok(await seed.evaluate(e=>e.getBoundingClientRect().height>=44));
  const logos=await page.$$eval('[data-retailer-code] img',es=>es.map(e=>({src:e.getAttribute('src'),loaded:e.complete&&e.naturalWidth>0})));assert.equal(logos.length,2);assert.ok(logos.every(e=>e.loaded&&e.src.startsWith('/images/retailers/')));
  await page.$eval('[data-retailer-code=key-food]',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),3);await page.type('#store-search','Miami');await page.waitForFunction(()=>document.querySelectorAll('[data-store-code]').length===1);
  await seed.evaluate(e=>e.focus({preventScroll:true}));const before=await page.evaluate(()=>scrollY);await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>scrollY),before);await page.waitForFunction(()=>document.querySelector('[data-retailer-code=seed-to-table]').getAttribute('aria-pressed')==='true');
  assert.equal(await page.$$eval('[data-store-code]',es=>es.length),0);assert.equal(await page.$eval('#store-search',e=>e.value),'Miami');assert.equal(await page.$$eval('#retailer-assortment button[data-store-product-card]',es=>es.length),3);
  await page.$eval('form[role=search] button',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);
  await page.$eval('[data-retailer-code=all]',e=>e.click());await page.waitForFunction(()=>document.querySelectorAll('[data-store-code]').length===4);assert.equal(await page.$eval('[data-retailer-code=all]',e=>e.getAttribute('aria-pressed')),'true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===390||width===1440){await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`retailers-${locale}-${width}.png`),fullPage:true});}
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
