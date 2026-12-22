const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

for(const [preference,locale] of [['no-preference','es'],['reduce','en']])test(`IMAGE-MOTION: subtle zoom, measured crossfade and reversible hover (${preference})`,async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:preference}]);
  await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
  await page.$eval('#instagram',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-112,behavior:'instant'}));
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#instagram > .site-container')).opacity==='1');
  await page.waitForFunction(()=>document.querySelector('#instagram img').complete);
  const post='#instagram a[href*="/p/"]';const image=`${post} > img`;
  const initial=await page.$eval(post,e=>({height:e.getBoundingClientRect().height,scroll:scrollY}));
  await page.hover(post);
  await page.waitForFunction(s=>{const n=new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).a;return n>1&&n<1.025}, {},image);
  const zoomFrame=await page.$eval(image,e=>({scale:new DOMMatrix(getComputedStyle(e).transform).a,duration:getComputedStyle(e).transitionDuration,animations:e.getAnimations().length}));
  assert.equal(zoomFrame.duration,'0.6s');assert.ok(zoomFrame.animations>0);
  await page.waitForFunction(s=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).a-1.025)<.00001,{},image);
  assert.ok(Math.abs(await page.$eval(post,e=>e.getBoundingClientRect().height)-initial.height)<.1);assert.equal(await page.evaluate(()=>scrollY),initial.scroll);
  await page.mouse.move(0,0);await page.waitForFunction(s=>new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).a===1,{},image);
  await page.focus(post);await page.waitForFunction(s=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).a-1.025)<.00001,{},image);await page.$eval(post,e=>e.blur());
  await page.$eval('#products',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-112,behavior:'instant'}));
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#products > .site-container')).opacity==='1'&&document.querySelector('.product-preview-image').dataset.alternateReady==='true');
  const before=await page.$eval('.product-card',e=>({height:e.getBoundingClientRect().height,scroll:scrollY}));
  const point=await page.$eval('.product-card',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+30}});await page.mouse.move(point.x,point.y);
  await page.waitForFunction(()=>{const opacity=Number(getComputedStyle(document.querySelector('.product-image-secondary')).opacity);return opacity>0&&opacity<1});
  const fadeFrame=await page.$eval('.product-image-secondary',e=>({opacity:getComputedStyle(e).opacity,duration:getComputedStyle(e).transitionDuration,scale:new DOMMatrix(getComputedStyle(e).transform).a,animations:e.getAnimations().length}));
  assert.equal(fadeFrame.duration,'0.4s, 0.6s');assert.ok(fadeFrame.animations>0);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-secondary')).opacity==='1');
  await page.waitForFunction(()=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.product-image-secondary')).transform).a-1.02)<.00001);
  await page.mouse.move(0,0);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.product-image-secondary')).opacity==='0');
  assert.ok(Math.abs(await page.$eval('.product-card',e=>e.getBoundingClientRect().height)-before.height)<.1);assert.equal(await page.evaluate(()=>scrollY),before.scroll);
  const out=path.resolve('../../tmp/image_motion_2026-12-05');await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,`${preference}.json`),JSON.stringify({zoomFrame,fadeFrame},null,2));
 }finally{await browser.close();}
});
