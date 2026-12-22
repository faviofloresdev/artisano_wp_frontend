const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');
test('Our story photo and copy reveal in sequence, replay, and retain a visible fade under reduced motion',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();
  for(const width of [1440,390])for(const motion of ['no-preference','reduce']){
   await page.setViewport({width,height:1000});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:motion}]);
   await page.goto(`http://127.0.0.1:3000/${width===1440?'es/nosotros':'en/about'}`,{waitUntil:'networkidle0'});
   if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   await page.waitForSelector('#about-story [data-card-reveal]');
   assert.equal(await page.$eval('#about-story > .site-container',e=>e.hasAttribute('data-reveal')),false);
   const top=await page.$eval('#about-story',e=>e.offsetTop);
   for(let pass=0;pass<2;pass++){
    await page.$eval('.site-footer',e=>e.scrollIntoView({block:'start',behavior:'instant'}));
    await page.waitForFunction(()=>[...document.querySelectorAll('#about-story [data-card-reveal]')].every(e=>getComputedStyle(e).opacity==='0'));
    await page.$eval(width===1440?'#about-story':'#about-story [data-card-reveal]',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await page.waitForFunction(desktop=>{const cards=document.querySelectorAll('#about-story [data-card-reveal]'),opacity=Number(getComputedStyle(cards[0]).opacity);return opacity>.1&&opacity<.9&&(!desktop||Number(getComputedStyle(cards[1]).opacity)<.1);},{},width===1440);
    if(motion==='reduce')assert.ok(await page.$$eval('#about-story [data-card-reveal]',es=>es.every(e=>getComputedStyle(e).transform==='none')));
    for(const block of await page.$$('#about-story [data-card-reveal]')){await block.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.waitForFunction(e=>getComputedStyle(e).opacity==='1',{},block);}
   }
   assert.equal(await page.$eval('#about-story',e=>e.offsetTop),top);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(motion==='no-preference'){const out=path.resolve(__dirname,'../../../../tmp/story-reveal');await fs.mkdir(out,{recursive:true});await(await page.$('#about-story')).screenshot({path:path.join(out,`story-${width}.png`)});}
  }
  await page.setJavaScriptEnabled(false);await page.goto('http://127.0.0.1:3000/es/nosotros#about-story',{waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('#about-story .site-container > div',es=>es.filter(e=>getComputedStyle(e).opacity==='1').length),2);
 }finally{await browser.close();}
});

test('The Home story block also reveals its title before the description, without a parent animation hiding it',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();
  for(const [width,motion] of [[1440,'no-preference'],[390,'reduce']]){
   await page.setViewport({width,height:1000});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:motion}]);
   await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle0'});
   if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   await page.waitForSelector('.story-strip [data-card-reveal]');
   assert.equal(await page.$eval('.story-strip > .site-container',e=>e.hasAttribute('data-reveal')),false);
   await page.$eval('.story-strip',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   await page.waitForFunction(()=>{const blocks=document.querySelectorAll('.story-strip [data-card-reveal]');return Number(getComputedStyle(blocks[0]).opacity)>.1&&Number(getComputedStyle(blocks[1]).opacity)<.1;});
   if(motion==='reduce')assert.ok(await page.$$eval('.story-strip [data-card-reveal]',es=>es.every(e=>getComputedStyle(e).transform==='none')));
   await page.waitForFunction(()=>[...document.querySelectorAll('.story-strip [data-card-reveal]')].every(e=>getComputedStyle(e).opacity==='1'));
  }
 }finally{await browser.close();}
});
