const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Store product assortment: real Strapi references, combined filters, per-store detail, product filtering and responsive layout',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/locations_2026-12-06');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  const response=await fetch(`http://127.0.0.1:18338/api/v1/content?locale=${locale}`),cms=await response.json(),product=cms.storeProducts.find(p=>p.slug==='arepa-queso'),traditional=cms.storeProducts.find(p=>p.slug==='arepa-tradicional');assert.ok(product&&traditional);
  const url=`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`;
  await page.setViewport({width,height:1000});await page.goto(url,{waitUntil:'networkidle0'});await page.waitForSelector('#store-product');
  assert.equal(await page.$$eval('[data-store-code]',es=>es.length),4);assert.equal(await page.$$eval('#store-product option',es=>es.length),8);
  const y=await page.evaluate(()=>scrollY);await page.select('#store-product',product.id);assert.equal(await page.evaluate(()=>scrollY),y);assert.equal(await page.$$eval('[data-store-code]',es=>es.length),2);
  await page.$eval('[data-retailer-code=key-food]',e=>e.click());await page.type('#store-search','33101');assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);assert.ok(await page.$('[data-store-code=qa-miami]'));
  await page.$eval('[data-store-products] summary',e=>e.click());assert.equal(await page.$$eval('[data-store-products] button[data-store-product-card]',es=>es.length),2);assert.ok((await page.$eval('[data-store-products]',e=>e.textContent)).includes(product.name));
  await page.$eval('form[role=search] button',e=>e.click());await page.select('#store-product',traditional.id);assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);assert.ok(await page.$('[data-store-code=qa-tampa]'));
  await page.$eval('[data-retailer-code=seed-to-table]',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);assert.ok(await page.$('[data-store-code=qa-seed-naples]'));
  await page.select('#store-product','all');await page.$eval('[data-retailer-code=all]',e=>e.click());assert.equal(await page.$eval('#store-product',e=>e.value),'all');assert.equal(await page.$$eval('[data-store-code]',es=>es.length),4);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===390||width===1440){await page.$eval('[data-store-products] summary',e=>e.click());await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`locales-productos-${locale}-${width}.png`),fullPage:true});}
  await page.goto(url+'?product=withdrawn-product',{waitUntil:'networkidle0'});assert.equal(await page.$$eval('[data-store-code]',es=>es.length),0);assert.equal(await page.$eval('#store-product',e=>e.value),'withdrawn-product');
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}/arepa-queso`,{waitUntil:'networkidle0'});const link=await page.$(`a[href$="?product=${product.id}"]`);assert.ok(link);await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),link.evaluate(e=>e.click())]);assert.equal(await page.$eval('#store-product',e=>e.value),product.id);assert.equal(await page.$$eval('[data-store-code]',es=>es.length),2);
  assert.ok((await page.$eval('meta[name=robots]',e=>e.content)).includes('noindex'));
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
