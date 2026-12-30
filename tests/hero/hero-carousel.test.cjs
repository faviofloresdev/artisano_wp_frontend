const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const path=require('node:path');
const fs=require('node:fs/promises');
const base=process.env.HERO_BASE_URL||'http://127.0.0.1:3000';
const out=path.resolve('../../tmp/hero_legibility_2026-12-04');
let browser,page;const errors=[];
const activePanel='.hero-carousel-panel[aria-hidden="false"]';
async function finishSlide(){await page.evaluate(()=>Promise.all(document.querySelector('.hero-carousel-track').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));}
async function image(){await finishSlide();return page.$eval(activePanel+' .hero-carousel-stage img',e=>decodeURIComponent(e.src));}
async function selected(){return page.$eval('.hero-carousel-indicators button[aria-pressed=true]',e=>e.getAttribute('aria-label'));}
before(async()=>{assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);await page.setViewport({width:1440,height:1000});await page.goto(base+'/es',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});
test('HERO-01 three complete banners cycle with their own heading, text, image, background and actions',async()=>{
 assert.equal(await page.$$eval('.hero-carousel-indicators button',e=>e.length),3);
 const height=await page.$eval('.home-hero',e=>e.getBoundingClientRect().height);
 assert.ok(height<=720,'Hero stays compact instead of growing with the video aspect ratio');
 const states=[];
 const expected=['artisano-productos-poster.webp','empanada-pollo-hero.webp','arepa-tradicional-hero.webp','artisano-productos-poster.webp'];
 for(let i=0;i<expected.length;i++){
  assert.ok((await image()).includes(expected[i]));
  await page.waitForFunction(()=>{const i=document.querySelector('.hero-carousel-panel[aria-hidden="false"] img');return i.complete&&i.naturalWidth>0;});
  const photo=await page.$eval(activePanel+' img',e=>({src:decodeURIComponent(e.src),width:e.width,height:e.height,fit:getComputedStyle(e).objectFit,alt:e.alt}));
  assert.ok(photo.src.includes('/images/home/hero/wide/')||photo.src.includes('/images/home/hero/video/'));assert.equal(photo.fit,'cover');assert.equal(photo.width,1440,'background covers the full viewport width');assert.ok(Math.abs(photo.height-height)<1,'background covers the full hero height within subpixel rounding');assert.ok(photo.alt.length>30);
  const state=await page.$eval(activePanel,e=>({title:e.querySelector('h1').textContent,text:e.querySelector('.hero-description').textContent,color:getComputedStyle(e).backgroundColor,link:new URL(e.querySelector('.hero-actions a').href).pathname}));
  states.push(state);assert.equal(await page.$$eval('h1',es=>es.length),1);
  assert.equal(state.link,i===2?'/es/nosotros':'/es/tienda');
  assert.equal(await page.$eval('.home-hero',e=>e.getBoundingClientRect().height),height);
  if(i<expected.length-1)await page.click('.hero-carousel-arrow--next');
 }
 for(const key of ['title','text','color'])assert.equal(new Set(states.slice(0,3).map(s=>s[key])).size,3,key+' changes with the banner');
 assert.deepEqual(states[0],states[3],'full banner returns to initial state');
 const controls=await page.evaluate(()=>({left:document.querySelector('.hero-carousel-arrow--previous').getBoundingClientRect().left,copy:document.querySelector('.home-hero-copy').getBoundingClientRect().left,right:document.querySelector('.hero-carousel-arrow--next').getBoundingClientRect().right,art:document.querySelector('.hero-art').getBoundingClientRect().right}));
 assert.ok(controls.left<controls.copy&&controls.right<=1440,'arrows sit at the sides of the full banner');
 await page.click('.hero-carousel-arrow--previous');assert.ok((await image()).includes('arepa-tradicional-hero.webp'));
 await page.click('.hero-carousel-arrow--previous');assert.ok((await image()).includes('empanada-pollo-hero.webp'));
 await page.click('.hero-carousel-arrow--previous');assert.ok((await image()).includes('artisano-productos-poster.webp'));
 await page.screenshot({path:path.join(out,'hero-desktop.png')});
});
test('HERO-02 keyboard and indicators select slides and announce the current image',async()=>{
 await page.focus('.hero-carousel');await page.keyboard.press('ArrowLeft');assert.match(await selected(),/3$/);
 await page.keyboard.press('ArrowRight');assert.match(await selected(),/1$/);
 await page.focus('.hero-carousel-indicators button:nth-child(2)');await page.keyboard.press('Enter');assert.match(await selected(),/2$/);
 assert.match(await page.$eval('.hero-carousel [aria-live]',e=>e.textContent),/2 de 3/);
 const focus=await page.$eval('.hero-carousel-indicators button:nth-child(2)',e=>({focused:document.activeElement===e,outline:parseFloat(getComputedStyle(e).outlineWidth)}));
 assert.equal(focus.focused,true);assert.ok(focus.outline>=2);
 const contrast=await page.$eval('.hero-carousel-indicators button:nth-child(2)',e=>{
  const l=color=>{const c=color.match(/[\d.]+/g).slice(0,3).map(v=>{v=Number(v)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const a=l(getComputedStyle(e).outlineColor),b=l(getComputedStyle(e.closest('.hero-carousel-indicators')).backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
 });assert.ok(contrast>=3,'focus remains visible on the alternate banner background');
 assert.equal(await page.$$eval('.hero-carousel-panel[aria-hidden="false"] img',e=>e.length),1);
 assert.equal(await page.$$eval('.hero-carousel-panel[aria-hidden="true"][inert]',e=>e.length),2);
});

test('HERO-06 full panels slide horizontally, wrap, and remain visible under the actual reduced-motion configuration',async()=>{
 for(const width of [1440,390]){
  await page.setViewport({width,height:844});await page.goto(base+'/es',{waitUntil:'networkidle0'});
  await page.evaluate(()=>scrollTo({top:300,behavior:'instant'}));
  const before=await scrollPosition();
  for(const selector of ['.hero-carousel-arrow--next','.hero-carousel-arrow--previous','.hero-carousel-arrow--previous']){
   const previous=await page.$eval(activePanel,e=>e.getAttribute('aria-label'));
   await page.click(selector);await settleLayout();
   const frames=await page.evaluate(()=>{
    const track=document.querySelector('.hero-carousel-track');
    const animations=track.getAnimations({subtree:true});
    for(const animation of animations){animation.pause();animation.currentTime=225;}
    const active=track.querySelector('[aria-hidden="false"]');
    return {count:animations.length,x:active.getBoundingClientRect().x,width:active.getBoundingClientRect().width,titleX:active.querySelector('h1').getBoundingClientRect().x,imageX:active.querySelector('img').getBoundingClientRect().x,previous:track.querySelector('.hero-carousel-panel[aria-hidden="true"]')?.inert};
   });
   assert.equal(frames.count,2,'outgoing and incoming full panels animate');
   const forward=selector.endsWith('--next');
   assert.ok(forward?frames.x>0:frames.x<0,'incoming panel follows the selected direction, including the wrap');
   assert.ok(Math.abs(frames.x)<frames.width,'panel is between its initial and final positions');
   assert.equal(frames.previous,true,'inactive content cannot receive focus');
   assert.deepEqual(await scrollPosition(),before,'animation never scrolls the page');
   if(forward)await page.screenshot({path:path.join(out,`hero-slide-mid-${width}.png`)});
   await page.evaluate(()=>document.querySelector('.hero-carousel-track').getAnimations({subtree:true}).forEach(a=>a.finish()));
   assert.equal(await page.$eval(activePanel,e=>Math.round(e.getBoundingClientRect().x)),0);
   const settled=await page.$eval(activePanel,e=>({titleX:e.querySelector('h1').getBoundingClientRect().x,imageX:e.querySelector('img').getBoundingClientRect().x}));
   for(const field of ['titleX','imageX'])assert.ok(Math.abs(frames[field]-settled[field]-frames.x)<1,'text and image travel with the full panel');
   assert.notEqual(await page.$eval(activePanel,e=>e.getAttribute('aria-label')),previous);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  await page.evaluate(()=>{const button=document.querySelector('.hero-carousel-arrow--next');for(let i=0;i<7;i++)button.click();});
  await finishSlide();assert.match(await selected(),/1$/,'rapid clicks keep circular state coherent');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.click('.hero-carousel-arrow--next');await settleLayout();
  assert.equal(await page.$eval(activePanel,e=>getComputedStyle(e).transitionProperty),'transform');
  assert.equal(await page.$eval(activePanel,e=>getComputedStyle(e).transitionDuration),'0.45s');
  assert.equal(await page.$eval('.hero-carousel-track',e=>e.getAnimations({subtree:true}).length),2,'manual slide remains animated when the OS requests reduced motion');
  await finishSlide();
  assert.match(await selected(),/2$/);assert.deepEqual(await scrollPosition(),before);
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
 }
});
test('HERO-03 mobile English full banners retain stable height and controls within viewport',async()=>{
 await page.setViewport({width:390,height:844});await page.goto(base+'/en',{waitUntil:'networkidle0'});
 assert.equal(await page.$eval('.hero-carousel-arrow--next',e=>e.getAttribute('aria-label')),'Next banner');
 for(const selector of ['.hero-carousel-arrow--next','.hero-carousel-arrow--previous']){
  const rect=await page.$eval(selector,e=>{const r=e.getBoundingClientRect();return{width:r.width,height:r.height,left:r.left,right:r.right};});
  assert.ok(rect.width>=44&&rect.height>=44);assert.ok(rect.left>=0&&rect.right<=390);
 }
 const height=await page.$eval('.home-hero',e=>e.getBoundingClientRect().height);
 assert.ok(height<=720,'Hero stays compact instead of growing with the video aspect ratio');
 const initialTitle=await page.$eval('h1',e=>e.textContent);
 await page.click('.hero-carousel-arrow--next');assert.match(await selected(),/2$/);
 assert.notEqual(await page.$eval('h1',e=>e.textContent),initialTitle);
 for(let step=0;step<3;step++){assert.equal(await page.$eval('.home-hero',e=>e.getBoundingClientRect().height),height);await page.click('.hero-carousel-arrow--next');}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await finishSlide();await page.screenshot({path:path.join(out,'hero-mobile.png'),fullPage:true});
});

async function settleLayout(){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));}
async function scrollPosition(){return page.evaluate(()=>({x:scrollX,y:scrollY}));}
test('HERO-04 arrows, indicators and keyboard retain scroll position in both languages and viewports',async()=>{
 for(const width of [1440,390])for(const locale of ['es','en']){
  await page.setViewport({width,height:844});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
  await page.evaluate(()=>scrollTo(0,300));await settleLayout();
  const initial=await scrollPosition();
  for(const selector of ['.hero-carousel-arrow--next','.hero-carousel-arrow--next','.hero-carousel-arrow--next','.hero-carousel-arrow--previous']){
   await page.click(selector);await settleLayout();
   assert.deepEqual(await scrollPosition(),initial,`${locale} ${width}: ${selector}`);
  }
  // Place the indicators in view before clicking; Puppeteer must not scroll to reveal them.
  await page.$eval('.hero-carousel-indicators',e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-420));await settleLayout();
  const before=await scrollPosition();
  const productsTop=await page.$eval('#products',e=>e.getBoundingClientRect().top+scrollY);
  for(const position of [2,3,1,3]){
   await page.click(`.hero-carousel-indicators button:nth-child(${position})`);await settleLayout();
   assert.deepEqual(await scrollPosition(),before,`${locale} ${width}: indicator ${position}`);
   assert.equal(await page.$eval('#products',e=>e.getBoundingClientRect().top+scrollY),productsTop,'following sections remain stationary');
  }
  await page.$eval('.hero-carousel-indicators button:nth-child(3)',e=>e.focus({preventScroll:true}));
  await page.keyboard.press('ArrowRight');await settleLayout();
  assert.deepEqual(await scrollPosition(),before,'keyboard navigation retains scroll');
 }
});
test('HERO-05 home category filters and reset retain scroll position',async()=>{
 for(const width of [1440,390]){
  await page.setViewport({width,height:844});await page.goto(base+'/es',{waitUntil:'networkidle0'});
  await page.$eval('.home-category-pills',e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300));await settleLayout();
  const before=await scrollPosition();
  for(const position of [2,3,1]){
   await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click(`.home-category-pills a:nth-child(${position})`)]);
   await settleLayout();assert.deepEqual(await scrollPosition(),before,`category ${position} at ${width}`);
  }
 }
});

test('HERO-07 photographs fill the hero behind light text and a non-interactive dark gradient',async()=>{
 for(const width of [1440,390])for(const locale of ['es','en']){
  await page.setViewport({width,height:1000});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
  for(let slide=0;slide<3;slide++){
   await finishSlide();
   await page.waitForFunction(()=>document.querySelector('.hero-carousel-panel[aria-hidden="false"] img').complete);
   const state=await page.$eval(activePanel,e=>{
    const panel=e.getBoundingClientRect(),image=e.querySelector('img').getBoundingClientRect(),overlay=getComputedStyle(e,'::after');
    return {width:panel.width,height:panel.height,imageWidth:image.width,imageHeight:image.height,left:image.left-panel.left,top:image.top-panel.top,mediaHeight:e.querySelector('.hero-art').getBoundingClientRect().height,copyBottom:e.querySelector('.home-hero-copy').getBoundingClientRect().bottom-panel.top,radius:getComputedStyle(e.querySelector('img')).borderRadius,gradient:overlay.backgroundImage,pointer:overlay.pointerEvents,overlayZ:Number(overlay.zIndex),copyZ:Number(getComputedStyle(e.querySelector('.home-hero-grid')).zIndex),colors:['h1','.hero-description','.hero-actions a:nth-child(2)'].map(s=>getComputedStyle(e.querySelector(s)).color)};
   });
   assert.equal(state.imageWidth,width);assert.ok(Math.abs(state.imageHeight-(width<=600?state.mediaHeight:state.height))<1);assert.equal(state.left,0);assert.equal(state.top,0);assert.equal(state.radius,'0px');
   if(width>600){assert.match(state.gradient,/linear-gradient/);assert.match(state.gradient,/0\.76|0\.86/);assert.equal(state.pointer,'none');assert.ok(state.copyZ>state.overlayZ);}
   if(width>600)assert.equal(state.colors[0],state.colors[1],'Desktop heading and description share the light foreground');
   assert.equal(state.colors[2],width<=600?'rgb(160, 16, 32)':'rgb(255, 250, 243)','Secondary CTA contrasts with its background');
   assert.equal(state.colors[0],width<=600?'rgb(160, 16, 32)':'rgb(255, 255, 255)');
   assert.equal(await page.$eval('.hero-carousel > .section-divider',e=>getComputedStyle(e).position),'absolute','SVG wave overlays the photograph at the bottom');
   if(slide===0)await page.screenshot({path:path.join(out,`hero-background-${locale}-${width}.png`)});
   await page.click('.hero-carousel-arrow--next');
  }
 }
});

test('HERO-08 large bold type and the localized gradient keep hero text readable over even a white background',async()=>{
 const evidence=[];
 for(const width of [1440,1024,390])for(const locale of ['es','en']){
  await page.setViewport({width,height:1000});await page.goto(base+'/'+locale,{waitUntil:'networkidle0'});
  for(let slide=0;slide<3;slide++){
   await finishSlide();
   const texts=await page.$eval(activePanel,e=>{
    // Browsers omit the default 180deg direction when serializing CSS gradients.
    const gradient=getComputedStyle(e,'::after').backgroundImage,vertical=!gradient.startsWith('linear-gradient(90deg'),panel=e.getBoundingClientRect();
    const matches=[...gradient.matchAll(/rgba?\(([^)]+)\)(?:\s+([\d.]+)%)?/g)];
    const solid=getComputedStyle(e,'::after').display==='none',solidColor=getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number);const stops=solid?[{color:solidColor,at:0},{color:solidColor,at:1}]:matches.map((m,i)=>({color:m[1].split(',').map(Number),at:m[2]===undefined?(i===0?0:1):Number(m[2])/100}));
    const luminance=rgb=>{const v=rgb.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    return ['h1','.hero-description'].map(selector=>{
     const text=e.querySelector(selector),r=text.getBoundingClientRect(),s=getComputedStyle(text),p=vertical?(r.bottom-panel.top)/panel.height:(r.right-panel.left)/panel.width;
     const next=stops.findIndex(stop=>stop.at>=p);if(next<1)throw Error('Missing gradient coverage for text');
     const a=stops[next-1],b=stops[next],t=(p-a.at)/(b.at-a.at),alpha=(a.color[3]??1)*(1-t)+(b.color[3]??1)*t;
     const background=a.color.slice(0,3).map((c,i)=>(c*(1-t)+b.color[i]*t)*alpha+255*(1-alpha));
     const foreground=s.color.match(/[\d.]+/g).slice(0,3).map(Number),l1=luminance(background),l2=luminance(foreground);
     return {selector,contrast:(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),fontSize:parseFloat(s.fontSize),weight:Number(s.fontWeight),font:s.fontFamily};
    });
   });
   for(const text of texts)assert.ok(text.contrast>=4.5,`${locale} ${width} slide ${slide+1} ${text.selector}: contrast ${text.contrast}`);
   assert.ok(texts[0].weight>=(width<=600?700:800));assert.match(texts[0].font,width<=600?/Trebuchet/:/Arial Black/);assert.ok(texts[1].fontSize>=18);
   evidence.push({width,locale,slide:slide+1,texts});
   if(slide===0)await page.screenshot({path:path.join(out,`legibility-${locale}-${width}.png`)});
   await page.click('.hero-carousel-arrow--next');
  }
 }
 await fs.writeFile(path.join(out,'contrast.json'),JSON.stringify(evidence,null,2));
});
