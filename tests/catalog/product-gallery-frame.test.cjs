const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Mobile gallery fits each selected photo without background bands and preserves inline zoom',{timeout:60000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [320,390]){
  const page=await browser.newPage();await page.setViewport({width,height:844,isMobile:true,hasTouch:true});
  await page.goto((process.env.PRODUCT_BASE_URL||'http://127.0.0.1:3000')+'/es/tienda/arepa-queso',{waitUntil:'networkidle0'});await page.evaluate(()=>document.querySelector('[data-cookie-reject]')?.click());
  const thumbnails=await page.$$('[data-product-gallery] [role=group] button');assert.ok(thumbnails.length>=2);
  for(const thumbnail of thumbnails){
   await thumbnail.evaluate(e=>e.click());
   await page.waitForFunction(()=>{const img=document.querySelector('[data-product-zoom] img');if(!img?.naturalWidth)return false;return Math.abs(img.clientWidth/img.clientHeight-img.naturalWidth/img.naturalHeight)<0.01;});
   const frame=await page.$eval('[data-product-zoom]',e=>{const img=e.querySelector('img'),r=e.getBoundingClientRect(),scale=Math.min(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight);return{horizontalGap:img.clientWidth-scale*img.naturalWidth,verticalGap:img.clientHeight-scale*img.naturalHeight,left:r.left,right:r.right};});
   assert.ok(frame.horizontalGap<2&&frame.verticalGap<2,'Photo fills its frame without empty bands');assert.ok(frame.left>=0&&frame.right<=width);
  }
  await page.$eval('[data-product-zoom]',e=>e.click());assert.equal(await page.$eval('[data-product-zoom]',e=>e.getAttribute('aria-pressed')),'true');
  await page.$eval('[data-product-gallery] [role=group] button',e=>e.click());assert.equal(await page.$eval('[data-product-zoom]',e=>e.getAttribute('aria-pressed')),'false');assert.equal(await page.$('dialog[open]'),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }}finally{await browser.close();}
});
