const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const puppeteer=require('puppeteer-core');

test('HOME-STORY: clear brand introduction, visible CTA, bilingual responsive layout and navigation',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const out=path.resolve('../../tmp/home_story_2026-12-05');await fs.mkdir(out,{recursive:true});
  for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/'+locale,{waitUntil:'networkidle0'});
   await page.$eval('.story-strip',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('.story-strip .site-container').dataset.revealed==='true');
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.story-strip .site-container')).opacity)>.99);
   const info=await page.$eval('.story-strip',section=>{const title=section.querySelector('h2'),link=section.querySelector('a'),p=section.querySelectorAll('p');return {title:title.textContent,body:p[1].textContent,label:p[0].textContent,href:link.getAttribute('href'),height:link.getBoundingClientRect().height,bg:getComputedStyle(link).backgroundColor,font:parseFloat(getComputedStyle(title).fontSize),overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.match(info.title,locale==='es'?/Ingredientes que conoces/:/Ingredients you know/);assert.match(info.body,/ARTISANO/);assert.match(info.body,locale==='es'?/maíz, quesos/:/corn, cheeses/);assert.match(info.body,locale==='es'?/familia/:/family/);assert.doesNotMatch(info.body,/sin preservantes|gluten.free|preservative.free|healthy|saludables/i);assert.match(info.label,/ARTISANO/);assert.equal(info.href,locale==='es'?'/es/nosotros':'/en/about');assert.ok(info.height>=44);assert.equal(info.bg,'rgb(249, 124, 6)');assert.ok(info.font<=56);assert.equal(info.overflow,false);
   await page.$eval('.story-strip a',e=>e.focus());assert.ok(await page.$eval('.story-strip a',e=>e===document.activeElement));
   if(width===390||width===1440){const section=await page.$('.story-strip');await section.screenshot({path:path.join(out,`story-${locale}-${width}.png`)});}
  }
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.$eval('.story-strip a',e=>e.click())]);assert.equal(new URL(page.url()).pathname,'/en/about');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
