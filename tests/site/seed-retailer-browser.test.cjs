const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Seed to Table sandbox: three product links, one sample location, combined filters, reset and no fake directions',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/seed-to-table');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [390,1440]){
  await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});
  await page.waitForSelector('[data-retailer-code=seed-to-table]');if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());
  assert.match(await page.$eval('[data-retailer-code=seed-to-table]',e=>e.textContent),/3 product/);
  await page.$eval('[data-retailer-code=seed-to-table]',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);
  assert.equal(await page.$eval('[data-store-code]',e=>e.dataset.storeCode),'qa-seed-naples');
  const links=await page.$$eval('#retailer-assortment button[data-store-product-card]',es=>es.map(e=>e.dataset.productId));assert.equal(links.length,3);
  assert.equal(await page.$$eval('#retailer-assortment [data-store-product-card] img',es=>es.length),3);
  await page.$eval('#retailer-assortment',e=>e.scrollIntoView({block:'center'}));
  await page.waitForFunction(()=>[...document.querySelectorAll('#retailer-assortment img')].every(e=>e.complete&&e.naturalWidth>0));
  assert.ok(await page.$$eval('#retailer-assortment [data-store-product-card]',es=>es.every(e=>getComputedStyle(e).flexDirection==='column'&&e.getBoundingClientRect().width>80)));
  assert.ok(await page.$$eval('#retailer-assortment [data-store-product-card]',es=>es.every(e=>e.getBoundingClientRect().width<=106&&e.querySelector('img').getBoundingClientRect().height<=106)));
  assert.ok(await page.$$eval('#retailer-assortment [data-store-product-card] > span:last-child',es=>es.every(e=>getComputedStyle(e).textAlign==='center'&&getComputedStyle(e).justifyContent==='center')));
  const cms=await(await fetch('http://127.0.0.1:18338/api/v1/content?locale='+locale)).json();
  for(const slug of ['arepa-tradicional','empanada-pollo','mini-arepa-queso'])assert.ok(links.includes(cms.storeProducts.find(p=>p.slug===slug).id));
  assert.equal(await page.$$eval('[data-store-code] a[href*="maps/dir"]',es=>es.length),0);
  await page.$eval('[data-store-products] summary',e=>e.click());assert.equal(await page.$$eval('[data-store-products] button[data-store-product-card]',es=>es.length),3);
  assert.equal(await page.$$eval('[data-store-products] [data-store-product-card] img',es=>es.length),3);
  await page.type('#store-search','Naples');assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);await page.$eval('#store-search',e=>{e.value='Miami';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.click('#store-search',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#store-search','Miami');assert.equal(await page.$$eval('[data-store-code]',es=>es.length),0);
  await page.$eval('form[role=search] button',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`seed-${locale}-${width}.png`),fullPage:true});
  await page.$eval('[data-retailer-code=all]',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),4);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
