const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

for(const preference of ['no-preference','reduce'])test(`REVEAL: visible entrances repeat on re-entry with stable scroll and no-JS fallback (${preference})`,async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:900});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:preference}]);
  await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle0'});
  await page.waitForSelector('[data-reveal]');
  if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$$eval('[data-reveal]',es=>es.length),4);
  // Products and story animate their children independently, not the parent.
  for(const target of ['#products','.story-strip'])assert.equal(await page.$eval(`${target} > .site-container`,e=>e.hasAttribute('data-reveal')),false);
  for(const target of ['#ingredients','.retail-section','#reviews','#instagram']){
   await page.$eval(target,e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-160,behavior:'instant'}));
   const before=await page.evaluate(()=>scrollY);
   await page.waitForFunction(s=>document.querySelector(`${s} > .site-container`).dataset.revealed==='true',{},target);
   await page.waitForFunction(s=>getComputedStyle(document.querySelector(`${s} > .site-container`)).opacity==='1',{},target);
   assert.equal(await page.evaluate(()=>scrollY),before);
   const duration=await page.$eval(`${target} > .site-container`,e=>getComputedStyle(e).transitionDuration);
   assert.ok(duration.split(',').every(d=>parseFloat(d)>=.65),duration);
  }
  await page.waitForFunction(()=>document.querySelector('#ingredients > .site-container').dataset.revealed==='false');
  await page.$eval('#ingredients',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-160,behavior:'instant'}));
  const before=await page.evaluate(()=>scrollY);
  await page.waitForFunction(()=>{const e=document.querySelector('#ingredients > .site-container'),opacity=Number(getComputedStyle(e).opacity);return e.dataset.revealed==='true'&&opacity>0&&opacity<1});
  const intermediate=await page.$eval('#ingredients > .site-container',e=>({opacity:getComputedStyle(e).opacity,transform:getComputedStyle(e).transform,animations:e.getAnimations().length}));
  assert.ok(Number(intermediate.opacity)>0&&Number(intermediate.opacity)<1);assert.notEqual(intermediate.transform,'none');assert.ok(intermediate.animations>0);
  const out=path.resolve('../../tmp/reveal_fix_2026-12-05');await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,`animation-${preference}.json`),JSON.stringify(intermediate,null,2));
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#ingredients > .site-container')).opacity==='1');assert.equal(await page.evaluate(()=>scrollY),before);
  await page.setJavaScriptEnabled(false);await page.reload({waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('[data-reveal]',es=>es.length),0);assert.equal(await page.$eval('#ingredients > .site-container',e=>getComputedStyle(e).opacity),'1');
 }finally{await browser.close();}
});
