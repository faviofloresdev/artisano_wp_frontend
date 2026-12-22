const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');
test('Product page: top-aligned gallery and inline mouse/touch zoom without modal or scroll jumps',{timeout:90000},async()=>{
 const out=path.resolve(__dirname,'../../../../tmp/product-inline-zoom');await fs.mkdir(out,{recursive:true});
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000,isMobile:width===390,hasTouch:width===390});
  await page.setCookie({name:'artisano_cookie_preferences',value:encodeURIComponent(JSON.stringify({version:1,external:false,updatedAt:Date.now()})),url:'http://127.0.0.1:3000'});
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}/arepa-queso`,{waitUntil:'networkidle0'});
  await page.waitForFunction(()=>{const i=document.querySelector('[data-product-zoom] img');return i?.complete&&i.naturalWidth>0;});
  const alignment=await page.evaluate(()=>({gallery:document.querySelector('[data-product-gallery]').getBoundingClientRect().top,layout:document.querySelector('.product-detail').getBoundingClientRect().top}));assert.ok(Math.abs(alignment.gallery-alignment.layout)<2,'No blank area above gallery');
  const zoom=await page.$('[data-product-zoom]'),before=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight}));
  if(width===390)await page.tap('[data-product-zoom]');else{const box=await zoom.boundingBox();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.35);}
  await page.waitForFunction(()=>document.querySelector('[data-product-zoom]').dataset.zoomed==='true');
  await page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('[data-product-zoom] img')).transform.slice(7))>1);
  assert.equal(await page.$('[data-product-gallery] dialog'),null);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before.y)<2);assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),before.height);
  await page.screenshot({path:path.join(out,`zoom-${locale}-${width}.png`),fullPage:false});
  if(width===390)await page.tap('[data-product-zoom]');else await page.mouse.move(0,0);
  await page.waitForFunction(()=>document.querySelector('[data-product-zoom]').dataset.zoomed==='false');
  const thumbnail='[data-product-gallery] [role=group] button';await page.$$eval(thumbnail,es=>es[es.length-1].click());await page.waitForFunction(()=>{const i=document.querySelector('[data-product-zoom] img');return i.complete&&i.naturalWidth>0;});
  assert.equal(await zoom.evaluate(e=>e.dataset.zoomed),'false');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await page.screenshot({path:path.join(out,`aligned-${locale}-${width}.png`),fullPage:false});await page.close();
 }}finally{await browser.close();}
});
