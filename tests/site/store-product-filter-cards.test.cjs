const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),path=require('node:path');
test('Where to buy: product cards filter actual CMS locations without navigation or viewport jumps ES/EN desktop/mobile',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en']){
  const cms=await(await fetch('http://127.0.0.1:18338/api/v1/content?locale='+locale)).json(),stores=cms.data.stores.items;
  for(const width of [320,390,1440]){
   const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000});
   const url=`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`;
   await page.goto(url,{waitUntil:'networkidle0'});await page.waitForSelector('[data-retailer-code]');if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());
   const codes=()=>page.$$eval('[data-store-code]',es=>es.map(e=>e.dataset.storeCode).sort());
   const expected=(chain,product='all',city='')=>stores.filter(s=>s.retailerCode===chain&&(product==='all'||s.products?.some(p=>p.id===product))&&(!city||s.city===city)).map(s=>s.code).sort();
   for(const retailer of cms.retailers){
    const available=[...new Map(stores.filter(s=>s.retailerCode===retailer.code).flatMap(s=>s.products||[]).map(p=>[p.id,p])).values()];if(!available.length)continue;
    await page.$eval(`[data-retailer-code="${retailer.code}"]`,e=>e.click());
    assert.deepEqual(await codes(),expected(retailer.code));assert.equal(await page.$$eval('#retailer-assortment a',es=>es.length),0);
    for(const product of available){
     const selector=`#retailer-assortment button[data-product-id="${product.id}"]`;
     await page.$eval(selector,e=>{e.scrollIntoView({block:'center',behavior:'instant'});e.focus({preventScroll:true});});const y=await page.evaluate(()=>scrollY);
     await page.keyboard.press('Enter');assert.equal(page.url(),url);assert.equal(await page.evaluate(()=>scrollY),y);
     assert.deepEqual(await codes(),expected(retailer.code,product.id));assert.equal(await page.$eval('#store-product',e=>e.value),product.id);assert.equal(await page.$eval(selector,e=>e.getAttribute('aria-pressed')),'true');
     await page.keyboard.press('Space');assert.deepEqual(await codes(),expected(retailer.code));assert.equal(await page.$eval('#store-product',e=>e.value),'all');
    }
    const product=available[0];await page.select('#store-product',product.id);assert.equal(await page.$eval(`#retailer-assortment button[data-product-id="${product.id}"]`,e=>e.getAttribute('aria-pressed')),'true');
    const location=stores.find(s=>s.retailerCode===retailer.code&&s.products?.some(p=>p.id===product.id));await page.type('#store-search',location.city);assert.deepEqual(await codes(),expected(retailer.code,product.id,location.city));
    if(await page.$('[data-store-products]')){
     await page.$eval('[data-store-products] summary',e=>e.click());const button=await page.$('[data-store-products] button[data-store-product-card]');assert.ok(button);await button.evaluate(e=>e.click());assert.equal(page.url(),url);
    }
    await page.$eval('form[role=search] button',e=>e.click());await page.select('#store-product','all');await page.$eval('[data-retailer-code=all]',e=>e.click());
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   if(width!==320){await page.$eval('[data-retailer-code=key-food]',e=>e.click());await page.$eval('#retailer-assortment button[data-store-product-card]',e=>e.click());await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/store-product-filters-${locale}-${width}.png`),fullPage:true});}
   await page.close();
  }
 }}finally{await browser.close();}
});
