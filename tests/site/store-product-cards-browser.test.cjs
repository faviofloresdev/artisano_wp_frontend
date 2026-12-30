const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core');
test('Store product names stay inside compact cards in both languages and viewport sizes',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});
  await page.waitForSelector('[data-retailer-code=seed-to-table]');
  if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());
  await page.$eval('[data-retailer-code=seed-to-table]',e=>e.click());
  await page.waitForSelector('#retailer-assortment [data-store-product-card]');
  const fits=()=>page.$$eval('[data-store-product-card]',cards=>cards.filter(card=>card.getClientRects().length).every(card=>{
   const name=card.lastElementChild,box=card.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(name);
   return name.scrollWidth<=name.clientWidth+1&&[...range.getClientRects()].every(rect=>rect.left>=box.left&&rect.right<=box.right&&rect.bottom<=box.bottom);
  }));
  assert.ok(await fits(),`${locale}/${width}: product labels must wrap inside their cards`);
  await page.$$eval('[data-store-products] summary',items=>items.forEach(e=>e.click()));
  assert.ok(await fits(),`${locale}/${width}: location cards must also contain product names`);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.$eval('#retailer-assortment',e=>e.scrollIntoView({block:'center'}));
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/store-product-cards-${locale}-${width}.png`),fullPage:true});
  await page.close();
 }}finally{await browser.close();}
});
