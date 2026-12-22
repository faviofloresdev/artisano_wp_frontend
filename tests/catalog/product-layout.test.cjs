const {before,after,test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises'),path=require('node:path');const puppeteer=require('puppeteer-core');
let browser,page;const errors=[],out=path.resolve('../../tmp/product_accordions_2026-12-05');
before(async()=>{await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));});
after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});
test('PRODUCT-LAYOUT-01 bilingual mobile/desktop show only Strapi-approved icons with closed accessible ingredient/allergen accordions',async()=>{
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  const item=(await fetch(`http://127.0.0.1:1337/api/v1/catalog/products/arepa-queso?locale=${locale}`).then(r=>r.json())).data;
  await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}/arepa-queso`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.deepEqual(await page.$$eval('[data-feature]',es=>es.map(e=>e.dataset.feature)),item.features.map(f=>f.code));assert.equal(await page.$$eval('[data-certified=true]',es=>es.length),0);
  assert.ok(await page.$$eval('details[data-information]',es=>es.length)>=3);assert.ok(await page.$$eval('details[data-information]',es=>es.every(e=>!e.open)));
  assert.ok(await page.$eval('[data-information=ingredients]',e=>e.getBoundingClientRect().height<=e.querySelector('summary').getBoundingClientRect().height+1));
  await page.focus('[data-information=ingredients] summary');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-information=ingredients]',e=>e.open),true);assert.ok((await page.$eval('[data-information=ingredients]',e=>e.textContent)).includes(item.details.ingredients));assert.ok(await page.$eval('[data-information=ingredients] p',e=>e.getBoundingClientRect().height>0));
  await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-information=ingredients]',e=>e.open),false);
  await page.focus('[data-information=allergens] summary');await page.keyboard.press('Space');assert.equal(await page.$eval('[data-information=allergens]',e=>e.open),true);assert.ok((await page.$eval('[data-information=allergens]',e=>e.textContent)).includes(item.details.allergens));await page.keyboard.press('Space');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await page.$eval('main a[href*="/compra-local?product="],main a[href*="/where-to-buy?product="]',e=>e.getBoundingClientRect().height>=44));
  if(width===390||width===1440){await page.$eval('[data-information=allergens] summary',e=>e.blur());await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.screenshot({path:path.join(out,`ficha-${locale}-${width}.png`),fullPage:true});}
 }
});
test('PRODUCT-LAYOUT-02 ingredients work without JavaScript and miniature products keep a single photo',async()=>{
 await page.setJavaScriptEnabled(false);await page.goto('http://127.0.0.1:3000/es/tienda/mini-arepa-queso',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');assert.equal(await page.$$eval('button[aria-label^="Ver foto"]',es=>es.length),0);
 await page.focus('[data-information=ingredients] summary');await page.keyboard.press('Enter');assert.equal(await page.$eval('[data-information=ingredients]',e=>e.open),true);await page.setJavaScriptEnabled(true);
});

test('PRODUCT-LAYOUT-03 confirmed empanada attributes wrap cleanly without certified badges',async()=>{
 for(const width of [320,390,1440]){
  await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/es/tienda/empanada-pollo',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$$eval('[data-feature]',es=>es.length),7);
  assert.equal(await page.$$eval('[data-certified=true]',es=>es.length),0);
  assert.equal(await page.$eval('[data-feature=high-protein]',e=>e.textContent.trim()),'Alto en proteína');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const boxes=await page.$$eval('[data-feature]',es=>es.map(e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,w:e.getBoundingClientRect().width})));
  assert.equal(boxes[0].y,boxes[2].y);assert.ok(boxes[3].y>boxes[0].y);assert.equal(boxes[0].w,boxes[6].w);
  if(width===390||width===1440)await page.screenshot({path:path.join(out,`empanada-es-${width}.png`),fullPage:true});
 }
});
