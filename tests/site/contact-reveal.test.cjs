const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');

test('Contact reveals hero, form, channels and locations with replay and reduced-motion fade',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();
  for(const width of [1440,390])for(const motion of ['no-preference','reduce']){
   await page.setViewport({width,height:600});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:motion}]);
   await page.goto(`http://127.0.0.1:3000/${width===1440?'es/contacto':'en/contact'}`,{waitUntil:'networkidle0'});
   if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   await page.waitForSelector('[data-contact-reveal="channels"] [data-card-reveal]');
   assert.equal(await page.$$eval('[data-contact-reveal] [data-card-reveal]',es=>es.length),5);
   const selector='[data-contact-reveal="channels"] > [data-card-reveal]';
   for(let pass=0;pass<2;pass++){
    await page.evaluate(()=>document.activeElement?.blur());
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await page.waitForFunction(s=>[...document.querySelectorAll(s)].every(e=>getComputedStyle(e).opacity==='0'),{},selector);
    await page.$eval(selector,e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-112,behavior:'instant'}));
    await page.waitForFunction(s=>{const es=document.querySelectorAll(s),v=Number(getComputedStyle(es[0]).opacity);return v>.1&&v<.9&& (innerWidth<1000||Number(getComputedStyle(es[1]).opacity)<.1);},{},selector);
    for(const block of await page.$$('[data-contact-reveal] [data-card-reveal]')){
     await block.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
     await page.waitForFunction(e=>getComputedStyle(e).opacity==='1',{},block);
     if(motion==='reduce')assert.equal(await block.evaluate(e=>getComputedStyle(e).transform),'none');
    }
   }
   await page.$eval('input[name="name"]',e=>e.focus());
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('input[name="name"]').closest('[data-card-reveal]')).opacity==='1');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setJavaScriptEnabled(false);await page.goto('http://127.0.0.1:3000/es/contacto',{waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('[data-contact-reveal] > div, [data-contact-reveal] > aside, [data-contact-reveal="locations"] > a',es=>es.every(e=>getComputedStyle(e).opacity==='1')),true);
 }finally{await browser.close();}
});
