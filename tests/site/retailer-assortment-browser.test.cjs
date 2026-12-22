const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Retailer-first directory: actual CMS assortment, toggle, keyboard, filters, responsive layout and stable viewport',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/stores-retailer-first');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en']){
  const cms=await(await fetch(`http://127.0.0.1:18338/api/v1/content?locale=${locale}`)).json();
  const expected=[...new Map(cms.data.stores.items.filter(s=>s.retailerCode==='key-food').flatMap(s=>s.products||[]).map(p=>[p.id,p])).values()];assert.ok(expected.length);
  const seedCount=new Set(cms.data.stores.items.filter(s=>s.retailerCode==='seed-to-table').flatMap(s=>(s.products||[]).map(p=>p.id))).size;
  for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});
   await page.waitForSelector('[data-retailer-code=key-food]');if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());assert.equal(await page.$eval('#retailer-assortment',e=>e.hidden),true);
   const card='[data-retailer-code=key-food]';assert.match(await page.$eval(card,e=>e.textContent),new RegExp(`${expected.length} product`));
   await page.$eval(card,e=>{e.scrollIntoView({block:'center'});e.focus({preventScroll:true});});const before=await page.evaluate(()=>scrollY);await page.keyboard.press('Enter');
   await page.waitForFunction(()=>!document.querySelector('#retailer-assortment').hidden);assert.equal(await page.evaluate(()=>scrollY),before);
   const links=await page.$$eval('#retailer-assortment button[data-store-product-card]',es=>es.map(e=>({text:e.textContent,id:e.dataset.productId})));
   assert.equal(links.length,expected.length);for(const p of expected)assert.ok(links.some(l=>l.text===p.name&&l.id===p.id));
   assert.equal(new Set(links.map(l=>l.id)).size,links.length);assert.equal(await page.$$eval('[data-store-code]',es=>es.length),3);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===1440){assert.ok(await page.evaluate(()=>document.querySelector('[data-retailer-code=key-food]').getBoundingClientRect().right<document.querySelector('#store-search').getBoundingClientRect().left));}
   if(width===390||width===1440){await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`retailer-products-${locale}-${width}.png`),fullPage:true});}
   await page.$eval(card,e=>e.click());assert.equal(await page.$eval('#retailer-assortment',e=>e.hidden),true);assert.equal(await page.$eval('[data-retailer-code=all]',e=>e.getAttribute('aria-pressed')),'true');
   await page.type('#store-search','Miami');await page.$eval('[data-retailer-code=seed-to-table]',e=>e.click());assert.equal(await page.$eval('#store-search',e=>e.value),'Miami');assert.equal(await page.$$eval('[data-store-code]',es=>es.length),0);assert.equal(await page.$$eval('#retailer-assortment button[data-store-product-card]',es=>es.length),seedCount);assert.equal(await page.$eval('#retailer-assortment',e=>e.hidden),false);
   await page.$eval('[data-retailer-code=all]',e=>e.click());assert.equal(await page.$$eval('[data-store-code]',es=>es.length),1);
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
