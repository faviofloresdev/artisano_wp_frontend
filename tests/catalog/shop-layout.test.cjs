const{before,after,test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');
const out=path.resolve('../../tmp/shop_2026-12-05');let browser,page;const errors=[];
before(async()=>{await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));});
after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});
test('SHOP-01 bilingual responsive catalog, real categories and accessible product navigation',async()=>{
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$$eval('.product-card',es=>es.length),7);assert.equal(await page.$$eval('.category-pills a',es=>es.length),3);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await page.$$eval('.category-pills a',es=>es.every(e=>e.getBoundingClientRect().height>=44)));
  if(width===1440){const ys=await page.$$eval('.product-card',es=>es.map(e=>e.getBoundingClientRect().y));assert.equal(ys[0],ys[2]);assert.ok(ys[3]>ys[0]);}
  if(width===390||width===1440){await page.evaluate(async()=>{for(const img of document.images){img.loading='eager';}await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});await page.screenshot({path:path.join(out,`tienda-${locale}-${width}.png`),fullPage:true});}
 }
});

test('SHOP-03 attribute filters combine, persist through category/search, can be removed and work without JavaScript',async()=>{
 for(const locale of ['es','en']){
  const route=`http://127.0.0.1:3000/${locale}/${locale==='es'?'tienda':'shop'}`;
  await page.setViewport({width:locale==='es'?1440:390,height:1000});await page.goto(route,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$$eval('aside input[type=checkbox]',es=>es.length),7);
  assert.equal(await page.$$eval('aside input[value=certified-gluten-free]',es=>es.length),0);
  await page.click('aside input[value=high-protein]');await page.click('aside input[value=gluten-free]');
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('aside button[type=submit]')]);
  assert.equal(await page.$$eval('.product-card',es=>es.length),4);assert.equal(await page.$$eval('aside input:checked',es=>es.length),2);
  await page.focus('.category-pills a[href*="category=arepas"]');await page.keyboard.press('Enter');await page.waitForFunction(()=>new URL(location.href).searchParams.get('category')==='arepas');await page.waitForSelector('.empty-state');assert.equal(await page.$$eval('.product-card',es=>es.length),0);
  await page.click('a[aria-label="'+(locale==='es'?'Quitar Alto en proteína':'Remove High protein')+'"]');await page.waitForFunction(()=>!new URL(location.href).search.includes('high-protein'));await page.waitForSelector('.product-card');assert.equal(await page.$$eval('.product-card',es=>es.length),3);assert.equal(await page.$$eval('aside input:checked',es=>es.length),1);
  await page.$eval('#q',e=>e.value='queso');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('form[role=search] button')]);assert.ok(new URL(page.url()).searchParams.getAll('features').includes('gluten-free'));assert.equal(await page.$$eval('.product-card',es=>es.length),locale==='es'?2:0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.setJavaScriptEnabled(false);await page.goto('http://127.0.0.1:3000/es/tienda',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.click('aside input[value=high-protein]');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('aside button[type=submit]')]);assert.equal(await page.$$eval('.product-card',es=>es.length),4);await page.setJavaScriptEnabled(true);
});
test('SHOP-02 category preserves search, search preserves category, empty state can recover',async()=>{
 await page.setViewport({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/es/tienda?q=queso',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
 assert.equal(await page.$$eval('.product-card',es=>es.length),2);
 await page.focus('.category-pills a[href*="category=arepas"]');await page.keyboard.press('Enter');await page.waitForFunction(()=>new URL(location.href).searchParams.get('category')==='arepas');
 assert.equal(new URL(page.url()).searchParams.get('q'),'queso');
 await page.$eval('#q',e=>e.value='no-existe-987');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('form[role=search] button')]);
 assert.equal(new URL(page.url()).searchParams.get('category'),'arepas');assert.equal(await page.$$eval('.product-card',es=>es.length),0);
 await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.empty-state a')]);assert.equal(await page.$$eval('.product-card',es=>es.length),7);
 await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.product-card-action')]);assert.ok(await page.$('[data-feature=gluten-free]'));
});
