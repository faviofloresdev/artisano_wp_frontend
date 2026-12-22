const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Local home and shop list only available products, with matching counts ES/EN mobile/desktop',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const response=await fetch(`http://127.0.0.1:18338/api/v1/catalog/products?locale=${locale}&inStock=true&pageSize=12`);assert.equal(response.status,200);const expected=await response.json(),slugs=expected.data.map(p=>p.slug);
  const page=await browser.newPage();await page.setViewport({width,height:1000});
  for(const shop of [false,true]){
   await page.goto(`http://127.0.0.1:3000/${locale}${shop?'/'+(locale==='es'?'tienda':'shop'):''}`,{waitUntil:'networkidle0'});
   const selector=shop?'#catalog .product-card h3 a':'#products .product-card h3 a';
   assert.deepEqual(await page.$$eval(selector,es=>es.map(e=>new URL(e.href).pathname.split('/').at(-1))),shop?slugs:slugs.slice(0,7));
   if(shop)assert.match(await page.$eval('#catalog [role=status]',e=>e.textContent),new RegExp('^'+expected.meta.pagination.total+' '));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }await page.close();
 }}finally{await browser.close();}
});
