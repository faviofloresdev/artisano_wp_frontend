const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('About: published CMS content, bilingual desktop/mobile, images, SVG transitions, motion and navigation',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const out=path.resolve(__dirname,'../../../../tmp/about-alignment');await fs.mkdir(out,{recursive:true});
  for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});const route=locale==='es'?'nosotros':'about';await page.goto(`http://127.0.0.1:3000/${locale}/${route}`,{waitUntil:'networkidle0'});
   await page.waitForSelector('[data-about-page]');if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');assert.equal(await page.$$eval('main h1',e=>e.length),1);
   assert.match(await page.$eval('h1',e=>e.textContent),locale==='es'?/Raíces colombianas/:/Colombian roots/);
   assert.equal(await page.$eval('h1',e=>getComputedStyle(e).color),await page.$eval('[data-about-page]',e=>{const probe=document.createElement('span');probe.style.color='var(--color-paper)';e.append(probe);const color=getComputedStyle(probe).color;probe.remove();return color;}));
   const body=await page.$eval('main',e=>e.textContent);assert.doesNotMatch(body,/Muy pronto compartiremos|Soon we will share|certificad|certified|100%|fundad|founded/i);
   assert.deepEqual(await page.$$eval('[data-about-section]',es=>es.map(e=>e.dataset.aboutSection)),['story','tradition','journey','ingredients']);assert.equal(await page.$$eval('[data-about-page] .section-divider svg',e=>e.length),4);assert.equal(await page.$('#about-people'),null);assert.match(body,/Key Food/);const colors=await page.$$eval('[data-about-section]',es=>es.map(e=>getComputedStyle(e).backgroundColor));assert.equal(new Set(colors).size,4);const visual=await page.evaluate(()=>{
    const blocks=[...document.querySelectorAll('[data-about-section]')];
    return blocks.filter(e=>e.querySelector('img')).map(e=>{
     const photo=e.querySelector('img').parentElement,copy=e.querySelector('h2').parentElement;
     const a=photo.getBoundingClientRect(),b=copy.getBoundingClientRect();
     return {radius:parseFloat(getComputedStyle(photo).borderTopLeftRadius),overlap:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top};
    });
   });assert.ok(visual.every(v=>v.radius>=14&&!v.overlap),'Photos have consistent rounding and never overlap copy');
   assert.equal(await page.$('#about-journey svg'),null,'Removed decorative arrow');
   const journey=await page.$eval('#about-journey',section=>{const title=section.querySelector('h2').getBoundingClientRect(),button=section.querySelector('a').getBoundingClientRect(),box=section.getBoundingClientRect();return{titleCenter:(title.left+title.right)/2,buttonCenter:(button.left+button.right)/2,center:(box.left+box.right)/2,cta:section.querySelector('a').classList.contains('brand-cta')};});
   assert.ok(Math.abs(journey.titleCenter-journey.center)<1&&Math.abs(journey.buttonCenter-journey.center)<1,'Store message and CTA are centered');assert.ok(journey.cta);
   assert.ok(await page.$eval('[data-about-page] .interior-hero',e=>e.getBoundingClientRect().height===parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--interior-hero-height'))));
   const aligned=await page.$eval('.interior-hero-content',e=>Math.abs(e.querySelector('h1').getBoundingClientRect().left-e.querySelector('a').getBoundingClientRect().left)<1);assert.ok(aligned,'Hero action aligns with heading');

   for(const section of await page.$$('[data-about-page] > section')){await section.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.waitForFunction(section=>{const content=section.querySelector(':scope > .site-container');if(content?.hasAttribute('data-story-reveal'))return [...content.querySelectorAll('[data-card-reveal]')].every(e=>e.dataset.cardVisible==='true'&&Number(getComputedStyle(e).opacity)>.99);return content?.dataset.revealed==='true'&&Number(getComputedStyle(content).opacity)>.99;},{},section);}
   const photos=await page.$$eval('[data-about-page] img',es=>es.map(e=>({loaded:e.complete&&e.naturalWidth>0,alt:e.alt})));assert.ok(photos.every(e=>e.loaded&&e.alt));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const store=await page.$(`[data-about-page] a[href="/${locale}/${locale==='es'?'compra-local':'where-to-buy'}"]`);assert.ok(store);assert.ok(await store.evaluate(e=>e.getBoundingClientRect().height>=44));
   if(width===390||width===1440){await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`nosotros-${locale}-${width}.png`),fullPage:true});await page.$eval('#about-journey',e=>e.scrollIntoView({block:'center',behavior:'instant'}));await(await page.$('#about-journey')).screenshot({path:path.join(out,`donde-estamos-${locale}-${width}.png`)});await page.emulateMediaFeatures([]);}
  }
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.$eval('[data-about-page] a',e=>e.focus());assert.ok(await page.$eval('[data-about-page] a',e=>parseFloat(getComputedStyle(e).transitionDuration)<.001));
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.$eval('[data-about-page] a',e=>e.click())]);assert.equal(new URL(page.url()).pathname,'/en/shop');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
