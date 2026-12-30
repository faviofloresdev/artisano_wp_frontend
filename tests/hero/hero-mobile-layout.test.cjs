const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Mobile banners put readable copy and usable CTAs over full-bleed background media',{timeout:100000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try { for(const locale of ['es','en'])for(const width of [320,390,600]){
  const page=await browser.newPage();await page.setViewport({width,height:844});await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
  if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  const original=await page.$eval('.home-hero',e=>e.getBoundingClientRect().height);
  for(let slide=0;slide<3;slide++){
   await page.evaluate(()=>Promise.all(document.querySelector('.hero-carousel-track').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
   const geometry=await page.$eval('.hero-carousel-panel[aria-hidden=false]',panel=>{
    const rect=e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};
    const media=panel.querySelector('.hero-art'),copy=panel.querySelector('.home-hero-copy'),image=panel.querySelector('video')||panel.querySelector('img'),controls=document.querySelector('.hero-carousel-controls');
    return{media:rect(media),copy:rect(copy),controls:rect(controls),fit:getComputedStyle(image).objectFit,buttons:[...panel.querySelectorAll('.hero-actions a')].map(e=>({rect:rect(e),bg:getComputedStyle(e).backgroundColor,border:parseFloat(getComputedStyle(e).borderTopWidth),font:parseFloat(getComputedStyle(e).fontSize),overflow:e.scrollWidth>e.clientWidth})),overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.ok(geometry.copy.top>=geometry.media.top&&geometry.copy.bottom<=geometry.media.bottom,'Copy overlays the background within its bounds');
   assert.equal(geometry.media.width,width,'Background fills the viewport width');assert.equal(geometry.media.height,original,'Background fills the entire hero height');
   assert.equal(geometry.fit,'cover');assert.ok(geometry.controls.top>=geometry.copy.bottom+8,'Controls do not cover the text or image');
   assert.notEqual(geometry.buttons[0].bg,geometry.buttons[1].bg,'Primary and secondary CTAs are distinct');assert.ok(geometry.buttons[1].border>=1,'Secondary CTA has a visible button outline');
   for(const button of geometry.buttons){assert.ok(button.rect.height>=48);assert.ok(button.rect.left>=0&&button.rect.right<=width);assert.ok(button.font>=14);assert.equal(button.overflow,false);}
   assert.equal(geometry.overflow,false);assert.equal(await page.$eval('.home-hero',e=>e.getBoundingClientRect().height),original);
   await page.$eval('.hero-carousel-arrow--next',e=>e.click());
  }
  await page.close();
 }}finally{await browser.close();}
});
