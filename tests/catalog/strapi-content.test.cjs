const {before,after,test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises'),path=require('node:path');const puppeteer=require('puppeteer-core');
let browser,page;const errors=[],out=path.resolve('../../tmp/strapi_catalog_2026-12-05');
const base='http://127.0.0.1:3000',api='http://127.0.0.1:1337/api/v1';
async function catalog(locale){return fetch(api+'/catalog/products?locale='+locale+'&pageSize=50').then(r=>r.json());}
async function capture(name){for(let y=0;y<await page.evaluate(()=>document.documentElement.scrollHeight);y+=700){await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await new Promise(r=>setTimeout(r,75));}await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(out,name),fullPage:true});}
before(async()=>{await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes(':4312'))errors.push('Mock request in normal development');});await page.setViewport({width:1440,height:1000});});
after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});
test('STRAPI-UI-01 shop uses seven real products, CMS background, category filters and empty search',async()=>{
 for(const locale of ['es','en']){
  const records=await catalog(locale);assert.equal(records.data.length,7);assert.ok(records.data.every(p=>!p.id.startsWith('00000000-')));
  const route=locale==='es'?'tienda':'shop';await page.goto(`${base}/${locale}/${route}`,{waitUntil:'networkidle0'});assert.equal(await page.$$eval('.product-card',e=>e.length),7);
  assert.deepEqual((await page.$$eval('.product-card h3',es=>es.map(e=>e.textContent))).sort(),records.data.map(p=>p.name).sort());
  const hero=await page.$eval('main > section:first-of-type',e=>({image:e.querySelector('img')?.getAttribute('src'),color:getComputedStyle(e.querySelector('h1')).color}));assert.ok(hero.image.includes('empanada-pollo-hero'));assert.equal(hero.color,'rgb(255, 250, 243)');
  if(locale==='es')await capture('tienda-completa.png');
  await page.goto(`${base}/${locale}/${route}?category=arepas`,{waitUntil:'networkidle0'});assert.equal(await page.$$eval('.product-card',es=>es.length),3);
  await page.goto(`${base}/${locale}/${route}?q=sin-coincidencia-12345`,{waitUntil:'networkidle0'});assert.equal(await page.$$eval('.product-card',es=>es.length),0);
 }
});
test('STRAPI-UI-02 every bilingual detail shows published image, complete ingredients and declared/unknown allergens',async()=>{
 for(const locale of ['es','en'])for(const item of (await catalog(locale)).data){
  const response=await page.goto(`${base}/${locale}/${locale==='es'?'tienda':'shop'}/${item.slug}`,{waitUntil:'networkidle0'});assert.equal(response.status(),200);assert.equal(await page.$eval('h1',e=>e.textContent),item.name);
  const body=await page.$eval('main',e=>e.textContent);assert.ok(body.includes(item.details.ingredients));assert.ok(body.includes(item.details.allergens));assert.ok(!body.includes('Fotografía próximamente'));assert.ok(!body.includes('Estamos completando los detalles'));
  assert.ok(await page.$eval('main img',e=>e.complete&&e.naturalWidth>0));
  if(item.slug==='arepa-tradicional'&&locale==='es')await capture('ficha-arepa-tradicional.png');
 }
});
test('STRAPI-UI-03 mobile gallery, missing detail and ingredients page work against real Strapi',async()=>{
 await page.setViewport({width:390,height:844});await page.goto(base+'/es/tienda/arepa-tradicional',{waitUntil:'networkidle0'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.focus('button[aria-label="Ver foto 2"]');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('button[aria-label="Ver foto 2"]').getAttribute('aria-pressed')==='true');await capture('ficha-mobile.png');
 await page.goto(base+'/es/tienda',{waitUntil:'networkidle0'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await capture('tienda-mobile.png');
 await page.goto(base+'/es/ingredientes',{waitUntil:'networkidle0'});assert.equal(await page.$$eval('#product-ingredients details',e=>e.length),7);
 assert.equal((await page.goto(base+'/es/tienda/no-existe-123',{waitUntil:'networkidle0'})).status(),404);
 await page.goto(base+'/es',{waitUntil:'networkidle0'});assert.equal(await page.$$eval('.home-product-grid .product-card',e=>e.length),7);assert.equal(await page.$$eval('.review-example-label',e=>e.length),0);
});
