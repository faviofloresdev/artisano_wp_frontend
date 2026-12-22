const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');

test('Root goes straight to Spanish home; English home remains accessible, including without JavaScript',{timeout:60000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{for(const javascript of [true,false]){
  const page=await browser.newPage();await page.setJavaScriptEnabled(javascript);
  for(const [route,locale]of [['/','es'],['/en','en']]){
   const response=await page.goto('http://127.0.0.1:3000'+route,{waitUntil:'networkidle0'});
   assert.equal(response.status(),200);assert.equal(new URL(page.url()).pathname,'/'+locale);
   assert.equal(await page.$eval('html',e=>e.lang),locale);assert.ok(await page.$('.hero-carousel'));
   assert.ok(!/Bienvenido\.|Welcome\./.test(await page.$eval('main',e=>e.textContent)));
  }await page.close();
 }}finally{await browser.close();}
});
