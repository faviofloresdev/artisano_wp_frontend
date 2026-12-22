const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const path=require('node:path');
const fs=require('node:fs/promises');
const base=process.env.HEADER_BASE_URL||'http://127.0.0.1:3000';
const out=path.resolve('../../tmp/section_transitions_2026-12-04');

test('SECTIONS-01 waves connect adjacent section colors without strips, gaps or shared product/ingredient backgrounds',async()=>{
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));await fs.mkdir(out,{recursive:true});
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  for(const width of [1920,1440,390]){
   await page.setViewport({width,height:1000});await page.goto(base+'/es',{waitUntil:'networkidle0'});
   const colors=await page.evaluate(()=>({products:getComputedStyle(document.querySelector('#products')).backgroundColor,ingredients:getComputedStyle(document.querySelector('#ingredients')).backgroundColor,ingredientWidth:document.querySelector('#ingredients').getBoundingClientRect().width}));
   assert.notEqual(colors.products,colors.ingredients,'ingredients has its own full-width surface');assert.equal(colors.ingredientWidth,width);
   const transitions=await page.$$eval('main > .section-divider',es=>es.map(e=>{
    const previous=e.previousElementSibling,next=e.nextElementSibling,path=e.querySelector('path'),r=e.getBoundingClientRect();
    return {from:getComputedStyle(e).backgroundColor,previous:getComputedStyle(previous).backgroundColor,to:getComputedStyle(path).fill,next:getComputedStyle(next).backgroundColor,topGap:r.top-previous.getBoundingClientRect().bottom,bottomGap:next.getBoundingClientRect().top-r.bottom,height:r.height,width:r.width,viewBox:e.querySelector('svg').getAttribute('viewBox'),bottomFilled:[1,600,1199].every(x=>path.isPointInFill(new DOMPoint(x,79))),topClear:!path.isPointInFill(new DOMPoint(600,0))};
   }));
   assert.equal(transitions.length,5);
   for(const transition of transitions){
    assert.equal(transition.from,transition.previous,'upper wave background matches the section above');assert.equal(transition.to,transition.next,'filled wave continues into the whole section below');
    assert.equal(transition.topGap,0);assert.equal(transition.bottomGap,0);assert.equal(transition.height,width===390?56:80);assert.equal(transition.width,width);assert.equal(transition.viewBox,'0 0 1200 80');assert.equal(transition.bottomFilled,true,'next-section color covers the complete bottom edge');assert.equal(transition.topClear,true);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   for(const selector of ['#products + .section-divider','#ingredients + .section-divider']){
    await page.$eval(selector,e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-250,behavior:'instant'}));
    await page.screenshot({path:path.join(out,`${selector.startsWith('#products')?'products-ingredients':'ingredients-story'}-${width}.png`)});
   }
  }
 }finally{await browser.close();}
});
