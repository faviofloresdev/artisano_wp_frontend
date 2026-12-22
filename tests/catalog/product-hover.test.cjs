const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

test('PRODUCT-HOVER: swaps matching images, resets, supports keyboard, retains layout and single-photo products',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  for(const locale of ['es','en']){
   await page.goto(`http://127.0.0.1:3000/${locale}#products`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   await page.waitForFunction(()=>document.querySelectorAll('[data-alternate-ready="true"]').length===4);
   assert.equal(await page.$$eval('.product-image-primary',es=>es.length),7);
   assert.equal(await page.$$eval('.product-image-secondary',es=>es.length),4);
   assert.ok(await page.$$eval('.product-image-secondary',es=>es.every(e=>e.alt===''&&e.getAttribute('aria-hidden')==='true')));
   const first=await page.$('.product-card');const before=await first.boundingBox();
   await page.hover('.product-card');
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-secondary')).opacity==='1');
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.product-image-primary')).opacity)<0.001);
   assert.equal((await first.boundingBox()).height,before.height);
   await page.mouse.move(0,0);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-primary')).opacity==='1');
   await page.focus('.product-card h3 a');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-secondary')).opacity==='1');
   await page.$eval('.product-card h3 a',e=>e.blur());
   await page.hover('.product-card:nth-child(5)');
   assert.equal(await page.$eval('.product-card:nth-child(5) .product-image-primary',e=>getComputedStyle(e).opacity),'1');
   const out=path.resolve('../../tmp/product_hover_2026-12-05');await fs.mkdir(out,{recursive:true});
   await page.hover('.product-card');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-secondary')).opacity==='1');
   await page.screenshot({path:path.join(out,`hover-${locale}.png`)});
  }
 }finally{await browser.close();}
});

test('PRODUCT-HOVER: failed alternate keeps primary; touch navigation remains usable',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  await page.setRequestInterception(true);
  page.on('request',r=>decodeURIComponent(r.url()).includes('/images/products/')&&decodeURIComponent(r.url()).includes('.png')?r.abort():r.continue());
  await page.goto('http://127.0.0.1:3000/es#products',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  await page.hover('.product-card');
  assert.equal(await page.$eval('.product-image-primary',e=>getComputedStyle(e).opacity),'1');
  assert.equal(await page.$eval('.product-preview-image',e=>e.dataset.alternateReady),'false');
  page.removeAllListeners('request');
  await page.setRequestInterception(false);
  await page.setViewport({width:390,height:844,hasTouch:true,isMobile:true});
  await page.goto('http://127.0.0.1:3000/en#products',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$eval('.product-image-primary',e=>getComputedStyle(e).opacity),'1');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const expected=await page.$eval('.product-card-action',e=>new URL(e.href).pathname);await page.$eval('.product-card-action',e=>e.scrollIntoView({behavior:'instant',block:'center'}));await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.tap('.product-card-action')]);
  assert.equal(new URL(page.url()).pathname,expected);
 }finally{await browser.close();}
});
