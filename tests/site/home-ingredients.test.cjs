const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

test('HOME-INGREDIENTS: paired photos, readable brand surface and prominent CTA in ES/EN desktop/mobile',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const out=path.resolve('../../tmp/home_ingredients_2026-12-05');await fs.mkdir(out,{recursive:true});
  const page=await browser.newPage();
  for(const locale of ['es','en'])for(const width of [320,390,768,1440,1920]){
   await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
   await page.$eval('#ingredients',e=>e.scrollIntoView());
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#ingredients > .site-container')).opacity==='1');
   await page.waitForFunction(()=>[...document.querySelectorAll('#ingredients img')].every(e=>e.complete&&e.naturalWidth>0));
   const info=await page.$eval('#ingredients',e=>{
    const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,bottom:r.bottom,right:r.right,height:r.height};};
    const photos=[...e.querySelectorAll('img')],copy=e.querySelector('h2').parentElement,link=e.querySelector('a');
    const lum=s=>{const c=s.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
    const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
    return {photos:photos.map(rect),copy:rect(copy),link:rect(link),background:getComputedStyle(e).backgroundColor,contrast:ratio(getComputedStyle(copy).color,getComputedStyle(e).backgroundColor),buttonContrast:ratio(getComputedStyle(link).color,getComputedStyle(link).backgroundColor),points:e.querySelectorAll('li').length,rotated:photos.some(p=>getComputedStyle(p).transform!=='none')};
   });
   assert.equal(info.photos.length,2);assert.equal(info.points,3);assert.equal(info.rotated,false);
   assert.equal(info.background,'rgb(160, 16, 32)');assert.ok(info.contrast>=4.5);assert.ok(info.buttonContrast>=4.5);assert.ok(info.link.height>=44);
   assert.ok(Math.abs(info.photos[0].y-info.photos[1].y)<.1);assert.ok(Math.abs(info.photos[0].height-info.photos[1].height)<.1);
   if(width>760)assert.ok(info.copy.x>=info.photos[1].right);else assert.ok(info.copy.y>=info.photos[0].bottom);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.focus('#ingredients a');assert.ok(await page.$eval('#ingredients a',e=>parseFloat(getComputedStyle(e).outlineWidth)>=2));
   await page.$eval('#ingredients a',e=>e.blur());
   if([390,1440].includes(width))await (await page.$('#ingredients')).screenshot({path:path.join(out,`ingredients-home-${locale}-${width}.png`)});
  }
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('#ingredients a')]);
  assert.equal(new URL(page.url()).pathname,'/en/ingredients');
 }finally{await browser.close();}
});
