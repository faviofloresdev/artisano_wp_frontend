const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Stores: real Strapi samples, bilingual responsive directory, city/ZIP search, reset and no fake directions',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/stores_2026-12-06');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});await page.waitForSelector('[data-store-code]');if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());
  assert.equal(await page.$$eval('[data-store-code]',es=>es.length),4);assert.equal(await page.$$eval('[data-store-code] a[href*="maps/dir"]',es=>es.length),0);assert.equal(await page.$$eval('[data-store-code] address',es=>es.length),4);assert.match(await page.$eval('main',e=>e.textContent),locale==='es'?/ficticios/:/fictitious/);assert.ok(await page.$('[data-store-map] [role=status]'));
  await page.type('#store-search','mIaMi');await page.waitForFunction(()=>document.querySelectorAll('[data-store-code]').length===1);assert.equal(await page.$eval('[data-store-code]',e=>e.dataset.storeCode),'qa-miami');const url=page.url();await page.keyboard.press('Enter');assert.equal(page.url(),url);
  await page.click('#store-search',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#store-search','32801');await page.waitForFunction(()=>document.querySelector('[data-store-code]')?.dataset.storeCode==='qa-orlando');
  await page.click('#store-search',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#store-search','no-match-123');await page.waitForFunction(()=>document.querySelectorAll('[data-store-code]').length===0);assert.match(await page.$eval('main',e=>e.textContent),locale==='es'?/No encontramos locales/:/No stores match/);
  await page.$eval('form[role=search] button',e=>e.click());await page.waitForFunction(()=>document.querySelectorAll('[data-store-code]').length===4);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===390||width===1440){await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`stores-${locale}-${width}.png`),fullPage:true});}
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
