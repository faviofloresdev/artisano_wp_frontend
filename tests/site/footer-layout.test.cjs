const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');
test('FOOTER: integrated columns, responsive hierarchy, touch targets and no collisions in ES/EN',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const out=path.resolve('../../tmp/footer_layout_2026-12-05');await fs.mkdir(out,{recursive:true});
  const page=await browser.newPage();
  for(const locale of ['es','en'])for(const width of [320,390,768,1024,1440]){
   await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
   const info=await page.evaluate(()=>{
    const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    return {brand:rect('.footer-brand'),newsletter:rect('.footer-newsletter'),discover:rect('.footer-discover'),help:rect('.footer-help'),input:rect('#newsletter-email'),button:rect('.newsletter-fields button'),overflow:document.documentElement.scrollWidth>innerWidth,integrated:document.querySelector('.footer-newsletter').parentElement.matches('.footer-grid'),links:[...document.querySelectorAll('.footer-grid nav a')].map(e=>e.getBoundingClientRect().height)};
   });
   assert.equal(info.integrated,true);assert.equal(info.overflow,false,`${locale} ${width}`);
   assert.equal(await page.$$eval('.footer-social > *',es=>es.length),2);
   assert.ok(await page.$$eval('.footer-social > *',es=>es.every(e=>e.getBoundingClientRect().width===44&&e.getBoundingClientRect().height===44&&e.querySelector('svg'))));
   const social=await page.$eval('.footer-social a[href*="instagram.com"]',e=>({href:e.href,label:e.getAttribute('aria-label'),target:e.target,rel:e.rel}));
   assert.equal(social.href,'https://www.instagram.com/artisano.bites/');assert.ok(social.label.includes('Instagram'));assert.equal(social.target,'_blank');assert.ok(social.rel.includes('noopener')&&social.rel.includes('noreferrer'));
   const blocks=[info.brand,info.newsletter,info.discover,info.help];
   for(let a=0;a<blocks.length;a++)for(let b=a+1;b<blocks.length;b++){
    const x=blocks[a],y=blocks[b];assert.ok(x.right<=y.x+1||y.right<=x.x+1||x.bottom<=y.y+1||y.bottom<=x.y+1,`overlap ${locale} ${width}`);
   }
   assert.ok(info.input.width>=150);assert.ok(info.button.height>=44);assert.ok(info.links.every(h=>h>=44));
   if(width===1440){assert.equal(info.brand.y,info.newsletter.y);assert.ok(info.newsletter.x>info.help.x);}
   if(width<=390){assert.ok(info.newsletter.y>=info.brand.bottom);assert.ok(info.discover.y>=info.newsletter.bottom);assert.equal(info.discover.y,info.help.y);}
   await page.$eval('.site-footer',e=>e.scrollIntoView());await page.waitForFunction(()=>document.querySelector('.footer-logo').complete);
   await page.$eval('.site-footer',e=>e.style.scrollMarginTop='112px');await page.$eval('.site-footer',e=>e.scrollIntoView());
   await (await page.$('.site-footer')).screenshot({path:path.join(out,`footer-${locale}-${width}.png`)});
  }
 }finally{await browser.close();}
});
