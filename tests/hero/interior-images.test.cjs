const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Interior photo heroes are distinct and loaded in ES/EN desktop/mobile; home imagery stays unchanged',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),errors=[],out=path.resolve('../../tmp/interior-hero-images');page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [390,1440]){
  const sources=[];
  for(const[es,en,slug]of [['tienda','shop','mini-empanada-pollo'],['nosotros','about','mini-arepa-queso'],['contacto','contact','mini-empanada-carne']]){
   await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?es:en}`,{waitUntil:'networkidle0'});
   if(await page.$('[data-cookie-reject]'))await page.$eval('[data-cookie-reject]',e=>e.click());
   await page.waitForFunction(()=>{const i=document.querySelector('.interior-hero img');return i?.complete&&i.naturalWidth>0;});
   const image=await page.$eval('.interior-hero img',e=>{const u=new URL(e.currentSrc,location.origin);return u.searchParams.get('url')||u.pathname;});sources.push(image);assert.equal(image,`/images/products/scenes/${slug}.jpeg`);
   assert.ok(await page.$eval('.interior-hero h1',e=>e.textContent.trim().length>0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await(await page.$('.interior-hero')).screenshot({path:path.join(out,`${en}-${locale}-${width}.png`)});
  }
  assert.equal(new Set(sources).size,3);
 }
 for(const locale of ['es','en']){
  await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
  const sources=await page.$$eval('.hero-carousel-panel img',es=>es.map(e=>{const u=new URL(e.getAttribute('src'),location.origin);return u.searchParams.get('url')||u.pathname;}));
  assert.deepEqual(sources,[ '/images/home/hero/wide/arepa-queso-hero.webp','/images/home/hero/wide/empanada-pollo-hero.webp','/images/home/hero/wide/arepa-tradicional-hero.webp']);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
