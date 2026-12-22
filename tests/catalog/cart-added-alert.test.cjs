const {test}=require('node:test');
const assert=require('node:assert/strict');
const p=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

test('Cart addition announces confirmed success, supports retry/dismiss/cart link without scrolling ES/EN desktop/mobile',{timeout:90000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const out=path.resolve(__dirname,'../../../../tmp/cart-added-alert');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.setViewport({width,height:1000});
   await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}/empanada-carne`,{waitUntil:'networkidle0'});
   if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   const button='[data-purchase-box] button.brand-cta';
   await page.waitForFunction(s=>{const e=document.querySelector(s);return e&&!e.disabled;},{},button);
   await page.$eval(button,e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const initial=await page.evaluate(()=>scrollY),keys=[];let fail=true;
   await page.setRequestInterception(true);
   page.on('request',async request=>{
    if(request.method()==='PUT'&&request.url().includes('/api/purchase/cart/line')){
     keys.push(request.headers()['idempotency-key']);
     if(fail){fail=false;return request.respond({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'PURCHASE_UNAVAILABLE'}})});}
    }
    await request.continue();
   });
   await page.click(button);await page.waitForSelector('[data-purchase-box] [role=alert]');
   assert.equal(await page.$('[data-cart-added]'),null,'Failure must not announce success');
   await page.$eval('[data-purchase-box] [role=alert] button',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const retryScroll=await page.evaluate(()=>scrollY);
   await page.click('[data-purchase-box] [role=alert] button');
   await page.waitForSelector('[data-cart-added]');
   assert.equal(keys[0],keys[1],'Retry keeps the original idempotency key');
   assert.equal(await page.evaluate(()=>scrollY),retryScroll,'Notification must not scroll the page');
   assert.equal(await page.$eval('[data-cart-added] [role=status]',e=>e.textContent),locale==='es'?'Producto añadido al carrito':'Product added to cart');
   assert.equal(await page.$('[data-purchase-box] [role=alert]'),null);
   const bounds=await page.$eval('[data-cart-added]',e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom};});
   assert.ok(bounds.left>=0&&bounds.right<=width&&bounds.top>=82&&bounds.bottom<1000);
   await page.screenshot({path:path.join(out,`${locale}-${width}.png`)});
   await page.click('[data-cart-added] button');assert.equal(await page.$('[data-cart-added]'),null);
   await page.$eval(button,e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const before=await page.evaluate(()=>scrollY);
   await page.click(button);await page.waitForSelector('[data-cart-added]');
   assert.equal(await page.evaluate(()=>scrollY),before);
   assert.equal(await page.evaluate(()=>!!document.activeElement?.closest('[data-cart-added]')),false,'Success must not move focus into the notification');
   assert.equal(await page.$$eval('[data-cart-added]',es=>es.length),1);
   const cart=await page.evaluate(locale=>fetch(`/api/purchase/cart?locale=${locale}`).then(r=>r.json()),locale);assert.equal(cart.data.quantity,2);
   await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('[data-cart-added] a')]);
   assert.equal(new URL(page.url()).pathname,locale==='es'?'/es/carrito':'/en/cart');
   await page.waitForSelector('[data-cart-line]');
   const remove=await page.$('[data-cart-line] button[class*=remove]');assert.ok(remove);await remove.click();await page.waitForFunction(()=>!document.querySelector('[data-cart-line]'));
   assert.ok(initial>=0);assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }}finally{await browser.close();}
});
