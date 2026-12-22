const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

test('HEADER-01 cart is icon-only and retains its accessible name and localized navigation',async()=>{
 const base=process.env.HEADER_BASE_URL||'http://127.0.0.1:3000';
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  for(const width of [1440,390])for(const locale of ['es','en']){
   await page.setViewport({width,height:900});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
   const cart=await page.$eval('.cart-link',e=>({text:e.textContent.trim(),name:e.getAttribute('aria-label'),icons:e.querySelectorAll('svg').length}));
   assert.equal(cart.text,'');assert.equal(cart.icons,1);assert.equal(cart.name,locale==='es'?'Carrito':'Cart');
   if(width===390)await page.click('.menu-toggle');
   await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.cart-link')]);
   assert.equal(new URL(page.url()).pathname,locale==='es'?'/es/carrito':'/en/cart');
   if(width===390)assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
 } finally {await browser.close();}
});

test('HEADER-03 store CTA is rightmost on desktop and all hero CTAs are opaque brand colors with readable text',async()=>{
 const base=process.env.HEADER_BASE_URL||'http://127.0.0.1:3000';assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
 const out=path.resolve('../../tmp/cta_color_2026-12-04');await fs.mkdir(out,{recursive:true});
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  for(const width of [1440,1024,390])for(const locale of ['es','en']){
   await page.setViewport({width,height:844});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
   const selector=width===390?'.navigation-cta--mobile':'.navigation-cta--desktop';
   if(width===390)await page.click('.menu-toggle');
   const header=await page.$eval(selector,e=>({right:e.getBoundingClientRect().right,left:e.getBoundingClientRect().left,height:e.getBoundingClientRect().height,edge:document.querySelector('.header-inner').getBoundingClientRect().right,tools:document.querySelector('.header-tools').getBoundingClientRect().right}));
   assert.ok(header.height>=44);if(width>900){assert.equal(header.right,header.edge);assert.ok(header.left>header.tools,'store CTA follows language and cart at the far right');}
   const buttons=await page.$$eval('.hero-actions a',es=>es.map(e=>{
    const s=getComputedStyle(e),rgb=c=>c.match(/[\d.]+/g).map(Number),l=c=>{const v=rgb(c).slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const a=l(s.backgroundColor),b=l(s.color),color=rgb(s.backgroundColor);
    return {background:s.backgroundColor,alpha:color.length===4?color[3]:1,opacity:s.opacity,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   }));
   assert.equal(buttons.length,6);assert.ok(buttons.every(b=>b.alpha===1&&b.opacity==='1'&&b.contrast>=4.5),'all three slides use opaque readable CTA buttons');
   assert.deepEqual([...new Set(buttons.map(b=>b.background))].sort(),['rgb(249, 124, 6)','rgb(4, 168, 171)'].sort());
   await page.screenshot({path:path.join(out,`cta-${locale}-${width}.png`)});
   await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click(selector)]);assert.equal(new URL(page.url()).pathname,locale==='es'?'/es/compra-local':'/en/where-to-buy');
   if(width===390){assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');await page.click('.menu-toggle');}
   assert.equal(await page.$eval(selector,e=>e.getAttribute('aria-current')),'page');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
 }finally{await browser.close();}
});

test('HEADER-02 navigation stays visible while scrolling and the mobile menu remains usable',async()=>{
 const base=process.env.HEADER_BASE_URL||'http://127.0.0.1:3000';
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  for(const width of [1440,390])for(const locale of ['es','en']){
   await page.setViewport({width,height:844});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
   const initial=await page.$eval('.home-hero',e=>e.getBoundingClientRect().top+scrollY);
   for(const top of [300,1200,99999,300]){
    await page.evaluate(top=>scrollTo({top,behavior:'instant'}),top);
    const header=await page.$eval('.site-header',e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,hit:e.contains(document.elementFromPoint(innerWidth/2,r.top+10)),padding:parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)};});
    assert.equal(header.top,0,`${width} ${locale} scroll ${top}`);assert.ok(header.bottom>0&&header.bottom<844);assert.equal(header.hit,true,'header appears above page content');
    assert.ok(header.padding>=header.bottom,'anchor offset accommodates sticky navigation');
    assert.equal(await page.$eval('.home-hero',e=>e.getBoundingClientRect().top+scrollY),initial,'sticky header preserves document layout');
   }
   if(width===390){
    const before=await page.evaluate(()=>scrollY);await page.click('.menu-toggle');
    assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'true');
    const bounds=await page.$eval('.main-navigation',e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom};});assert.ok(bounds.top>=0&&bounds.bottom<=844);
    await page.keyboard.press('Escape');assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');assert.equal(await page.evaluate(()=>scrollY),before);
    await page.click('.menu-toggle');
   }
   await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.main-navigation a:nth-child(2)')]);
   assert.equal(new URL(page.url()).pathname,locale==='es'?'/es/tienda':'/en/shop');
   if(width===390)assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
 }finally{await browser.close();}
});
