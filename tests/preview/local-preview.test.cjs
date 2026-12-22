const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const puppeteer=require('puppeteer-core');
const base=process.env.PREVIEW_BASE_URL||'http://127.0.0.1:3000';
const simulation='http://127.0.0.1:4312/catalog';
const out=path.resolve('../../tmp/preview_local_2026-12-04');
let browser,page,initialTotal;const errors=[];
async function mode(value){const r=await fetch(simulation+'/__test/mode',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:value})});assert.equal(r.status,200);}
async function go(route){return page.goto(base+route,{waitUntil:'networkidle0'});}
async function select(selector){await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click(selector)]);}
before(async()=>{
 assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
 initialTotal=(await fetch('http://127.0.0.1:1337/api/v1/catalog/products?locale=es').then(r=>r.json())).meta.pagination.total;
 await mode('preview');await fs.mkdir(out,{recursive:true});
 browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:1000});
});
after(async()=>{await mode('preview');if(browser)await browser.close();assert.deepEqual(errors,[]);});
test('PREVIEW-01 local demo displays seven reference photos and compact categories under the correct heading',async()=>{
 assert.equal((await go('/es#products')).status(),200);
 assert.equal(await page.$eval('#home-products-title',e=>e.textContent),'¿Qué se te antoja hoy?');
 assert.equal(await page.$('.catalog-preview-note'),null);
 assert.equal(await page.$$eval('.family-card',e=>e.length),0);
 assert.equal(await page.$$eval('.home-category-pills a',e=>e.length),3);
 assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
 await page.waitForFunction(()=>[...document.querySelectorAll('.product-preview-image .product-image-primary')].length===7&&[...document.querySelectorAll('.product-preview-image .product-image-primary')].every(i=>i.complete&&i.naturalWidth>0));
 const rows=await page.$$eval('#products .product-card',es=>Object.values(es.reduce((a,e)=>{const y=Math.round(e.getBoundingClientRect().top);a[y]=(a[y]||0)+1;return a;},{})));
 assert.deepEqual(rows,[4,3]);assert.match(await page.$eval('meta[name=robots]',e=>e.content),/noindex/);
 const names=await page.$$eval('#products h3',es=>es.map(e=>e.textContent));assert.equal(new Set(names).size,7);assert.ok(names.every(n=>!n.includes('Demo')));
 await page.screenshot({path:path.join(out,'home-demo-desktop.png'),fullPage:true});
});
test('PREVIEW-02 category selection filters demo products and keeps their matching reference photos',async()=>{
 await select('.home-category-pills a[href*="category=arepas"]');
 assert.equal(await page.$$eval('#products .product-card',e=>e.length),3);
 assert.ok((await page.$$eval('#products h3',es=>es.map(e=>e.textContent))).every(n=>/arepa/i.test(n)));
 await select('.home-category-pills a[href*="category=empanadas"]');
 assert.equal(await page.$$eval('#products .product-card',e=>e.length),4);
 assert.ok((await page.$$eval('.product-preview-image .product-image-primary',es=>es.map(e=>decodeURIComponent(e.src)))).every(url=>url.includes('empanada-')));
 await page.reload({waitUntil:'networkidle0'});assert.equal(await page.$eval('.home-category-pills a[aria-current]',e=>e.textContent),'Empanadas');
});
test('PREVIEW-03 English and mobile demo remain readable; unknown category clears without unrelated cards',async()=>{
 await page.setViewport({width:390,height:844});await go('/en#products');
 assert.equal(await page.$('.catalog-preview-note'),null);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:path.join(out,'home-demo-mobile.png'),fullPage:true});
 await go('/es?category=unknown#products');assert.equal(await page.$$eval('#products .product-card',e=>e.length),0);
 await select('#products .catalog-notice a');assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
});
test('PREVIEW-04 unavailable simulation recovers, staff stays on real backend and no catalog data is written',async()=>{
 await mode('unavailable');await page.reload({waitUntil:'networkidle0'});assert.equal(await page.$$eval('#products .product-card',e=>e.length),0);
 assert.match(await page.$eval('#products .catalog-notice',e=>e.textContent),/no está disponible/);
 await mode('preview');await page.reload({waitUntil:'networkidle0'});assert.equal(await page.$$eval('#products .product-card',e=>e.length),7);
 assert.equal((await fetch(base+'/api/staff/session')).status,401);
 const total=(await fetch('http://127.0.0.1:1337/api/v1/catalog/products?locale=es').then(r=>r.json())).meta.pagination.total;
 assert.equal(total,initialTotal);
});
