const{before,after,test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');
const base='http://127.0.0.1:3000',out=path.resolve(__dirname,'../../../../tmp/cta_2026-12-09');let browser,page;const errors=[];
const expected={background:'rgb(191, 75, 0)',color:'rgb(255, 250, 243)',radius:'8px',font:'15px',weight:'600',line:'24px',padding:'10px 16px',border:'0px'};
async function visit(route,width=1440){await page.setViewport({width,height:1000});await page.goto(base+route,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.mouse.move(0,0);}
async function audit(){const styles=await page.$$eval('.brand-cta',nodes=>nodes.map(n=>{const s=getComputedStyle(n);return{text:n.textContent.trim().slice(0,65),style:{background:s.backgroundColor,color:s.color,radius:s.borderRadius,font:s.fontSize,weight:s.fontWeight,line:s.lineHeight,padding:s.padding,border:s.borderTopWidth}};}));assert.ok(styles.length>=3);for(const button of styles)assert.deepEqual(button.style,expected,button.text);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));return styles.length;}
before(async()=>{await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));},{timeout:30000});
after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});

test('CTA-05 Contact has a full-width background photo, readable copy and usable action on desktop and mobile',async()=>{
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
  await visit(`/${locale}/${locale==='es'?'contacto':'contact'}`,width);
  await page.waitForFunction(()=>{const image=document.querySelector('[data-contact-hero-image]');return image?.complete&&image.naturalWidth>0;});
  const view=await page.$eval('[data-contact-page] .interior-hero',hero=>{
   const image=hero.querySelector('[data-contact-hero-image]'),box=hero.getBoundingClientRect(),photo=image.getBoundingClientRect(),copy=hero.querySelector('h1'),button=hero.querySelector('a');
   return{width:box.width,imageWidth:photo.width,height:box.height,imageHeight:photo.height,imageTop:photo.top-box.top,imageLeft:photo.left-box.left,objectFit:getComputedStyle(image).objectFit,overlay:getComputedStyle(hero,'::after').backgroundColor,gradient:getComputedStyle(hero,'::after').backgroundImage,headingColor:getComputedStyle(copy).color,buttonColor:getComputedStyle(button).color,buttonLeft:button.getBoundingClientRect().left,headingLeft:copy.getBoundingClientRect().left,buttonBottom:button.getBoundingClientRect().bottom-box.top};
  });
  assert.equal(view.width,view.imageWidth);assert.equal(view.height,view.imageHeight);assert.equal(view.imageTop,0);assert.equal(view.imageLeft,0);assert.equal(view.objectFit,'cover');
  assert.ok(view.gradient!=='none'||view.overlay!=='rgba(0, 0, 0, 0)','Background has a dark text overlay');
  assert.equal(view.headingColor,expected.color);assert.equal(view.buttonColor,expected.color);assert.ok(Math.abs(view.buttonLeft-view.headingLeft)<1);
  assert.ok(view.buttonBottom<view.height-(width<=600?56:80),'Action stays above the SVG wave');
  if(locale==='es'&&(width===390||width===1440))await page.screenshot({path:path.join(out,`contact-background-${width}.png`)});
 }
});
test('CTA-01 Spanish public pages share the reference visual style, including product, cart and checkout',async()=>{
 let count=0;for(const route of ['/es','/es/tienda','/es/nosotros','/es/ingredientes','/es/contacto','/es/compra-local','/es/preguntas-frecuentes','/es/privacidad','/es/carrito','/es/checkout']){await visit(route);count+=await audit();}
 await visit('/es/tienda');const product=await page.$eval('a[href*="/tienda/"]',e=>e.getAttribute('href'));await visit(product);count+=await audit();assert.ok(count>50);
});
test('CTA-02 header, hero and footer have matching hover and keyboard focus states',async()=>{
 await visit('/es');for(const selector of ['.navigation-cta--desktop','.hero-primary-cta','.newsletter-fields button']){
  await page.hover(selector);await new Promise(r=>setTimeout(r,220));assert.equal(await page.$eval(selector,e=>getComputedStyle(e).backgroundColor),'rgb(169, 64, 0)');assert.equal(await page.$eval(selector,e=>getComputedStyle(e).color),expected.color);
  await page.keyboard.press('Tab');await page.focus(selector);assert.ok(await page.$eval(selector,e=>e.matches(':focus-visible')));assert.equal(await page.$eval(selector,e=>getComputedStyle(e).outlineWidth),'3px');await page.mouse.move(0,0);
 }
 await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,'home-desktop.png'),fullPage:true});
 const button=await page.$('.newsletter-fields button');await button.screenshot({path:path.join(out,'footer-cta.png')});
});
test('CTA-03 English and mobile pages retain consistent style and fit the viewport',async()=>{
 for(const width of [320,390,768])for(const route of ['/en','/en/about','/en/contact','/en/where-to-buy','/en/shop']){await visit(route,width);await audit();}
 await visit('/en',390);assert.equal(await page.$eval('.navigation-cta--desktop',e=>getComputedStyle(e).display),'none');assert.notEqual(await page.$eval('.navigation-cta--mobile',e=>getComputedStyle(e).display),'none');await page.screenshot({path:path.join(out,'home-mobile.png'),fullPage:true});
});
test('CTA-04 newsletter validation and cookie actions remain functional without sending data',async()=>{
 await visit('/es');await page.$eval('.newsletter-fields button',e=>e.click());await page.waitForSelector('#newsletter-email-error');assert.ok(await page.$('#newsletter-consent-error'));
 await page.evaluate(()=>{document.cookie='artisano_cookie_preferences=; Path=/; Max-Age=0';});await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('[data-cookie-banner]');for(const selector of ['[data-cookie-accept]','[data-cookie-reject]'])assert.equal(await page.$eval(selector,e=>getComputedStyle(e).backgroundColor),expected.background);await page.click('[data-cookie-reject]');assert.equal(await page.$('[data-cookie-banner]'),null);
});
