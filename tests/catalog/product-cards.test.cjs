const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');
const base=process.env.PREVIEW_BASE_URL||'http://127.0.0.1:3000';
const out=path.resolve('../../tmp/product_cards_2026-12-04');
let browser,page;
before(async()=>{
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
 await fetch('http://127.0.0.1:4312/catalog/__test/mode',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'preview'})});
 await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();
});
after(async()=>{if(browser)await browser.close();});

test('CARDS-03 home categories omit quantity badges while shop retains package presentations',async()=>{
 for(const [locale,shop] of [['es','tienda'],['en','shop']]){
  await page.goto(`${base}/${locale}?category=arepas#products`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$$eval('.product-card-meta span + span',es=>es.length),0);
  await page.goto(`${base}/${locale}/${shop}`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.ok(await page.$$eval('.product-card-meta span + span',es=>es.length)>0);
 }
});
test('CARDS-01 seven distinct product cards show matching photos, presentations and working detail links',async()=>{
 await page.setViewport({width:1440,height:1000});await page.goto(base+'/es#products',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
 await page.waitForFunction(()=>[...document.querySelectorAll('.product-preview-image .product-image-primary')].length===7&&[...document.querySelectorAll('.product-preview-image .product-image-primary')].every(i=>i.complete&&i.naturalWidth>0));
 const cards=await page.$$eval('.product-card',es=>es.map(e=>({name:e.querySelector('h3').textContent,presentation:e.querySelector('.product-card-meta span:last-child').textContent,summary:e.querySelector('p').textContent,radius:parseFloat(getComputedStyle(e).borderRadius),height:e.getBoundingClientRect().height,actionHeight:e.querySelector('.product-card-action').getBoundingClientRect().height})));
 assert.equal(new Set(cards.map(c=>c.name)).size,7);assert.ok(cards.every(c=>!/unidades|stock|disponible/i.test(c.presentation)));assert.equal(await page.$$eval('.product-card-meta span + span',es=>es.length),0);
 assert.ok(cards.every(c=>c.radius>=16&&c.actionHeight>=44&&c.summary.length>20));
 assert.equal(await page.$('.catalog-preview-note'),null);assert.doesNotMatch(await page.$eval('main',e=>e.textContent),/Vista de demostración|Producto de ejemplo|Demo \d|propio espacio/);
 await page.$eval('#products',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-112,behavior:'instant'}));await page.screenshot({path:path.join(out,'cards-desktop.png')});
 await page.focus('.product-card h3 a');assert.ok(await page.$eval('.product-card',e=>parseFloat(getComputedStyle(e).outlineWidth))>=2);
 const expected=await page.$eval('.product-card-action',e=>new URL(e.href).pathname);await page.focus('.product-card-action');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.keyboard.press('Enter')]);assert.equal(new URL(page.url()).pathname,expected);assert.equal(await page.$eval('h1',e=>e.textContent),cards[0].name);
});
test('CARDS-02 mobile English cards stay readable and Where to buy is a usable header and hero CTA',async()=>{
 await page.setViewport({width:390,height:844});await page.goto(base+'/en',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
 await page.click('.menu-toggle');
 const cta=await page.$eval('.navigation-cta',e=>({text:e.textContent,height:e.getBoundingClientRect().height,background:getComputedStyle(e).backgroundColor}));assert.equal(cta.text,'Where to buy');assert.ok(cta.height>=44);assert.notEqual(cta.background,'rgba(0, 0, 0, 0)');
 await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.navigation-cta')]);assert.equal(new URL(page.url()).pathname,'/en/where-to-buy');assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');
 await page.goto(base+'/en',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');const hero=await page.$eval('.hero-carousel-panel[aria-hidden="false"] .hero-secondary-cta',e=>({height:e.getBoundingClientRect().height,border:getComputedStyle(e).borderTopWidth}));assert.ok(hero.height>=44);assert.equal(hero.border,'1px');
 await page.$eval('#products',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-98,behavior:'instant'}));
 assert.equal(await page.$$eval('.product-card-meta',es=>es.length),7);assert.doesNotMatch(await page.$eval('.home-product-grid',e=>e.textContent),/\d+ pieces|stock|available/i);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:path.join(out,'cards-mobile.png')});
 const expected=await page.$eval('.product-card-action',e=>new URL(e.href).pathname);await page.focus('.product-card-action');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.keyboard.press('Enter')]);assert.equal(new URL(page.url()).pathname,expected);
});
