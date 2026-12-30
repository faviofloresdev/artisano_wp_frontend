const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');

test('Catering: published CMS content, tray/size inquiry, reel consent and responsive ES/EN',{timeout:150000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [1440,768,390,320]){
  const cms=await fetch('http://127.0.0.1:18338/api/v1/content?locale='+locale).then(r=>r.json());assert.ok(cms.data.catering?.title);assert.equal(cms.data['catering-trays'].items.length,3);assert.deepEqual(cms.data['catering-sizes'].items.map(i=>i.title),['50','100','150']);
  const page=await browser.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).hostname.endsWith('instagram.com'))external.push(r.url());});await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/'+locale+'/catering',{waitUntil:'networkidle0'});await page.waitForSelector('[data-party-tray]');
  if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  assert.equal(await page.$eval('h1',e=>e.textContent),cms.data.catering.title);assert.equal(await page.$$eval('h1',es=>es.length),1);assert.equal(await page.$$eval('[data-party-tray]',es=>es.length),3);assert.equal(await page.$$eval('[data-party-size]',es=>es.length),3);
  assert.equal(await page.$eval('.main-navigation a[href$="/catering"]',e=>e.getAttribute('aria-current')),'page');assert.ok(await page.$('.footer-discover a[href$="/catering"]'));
  const other=locale==='es'?'en':'es';assert.ok(await page.$(`.header-tools a[href="/${other}/catering"]`));
  const reel='https://www.instagram.com/reel/DgA7wO4RO1g/';assert.equal(await page.$$eval('a[href="'+reel+'"]',es=>es.length)>=2,true);assert.equal(external.length,0,'Instagram does not load before external-content consent');
  for(const [index,card]of (await page.$$('[data-party-tray]')).entries()){await card.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForFunction(i=>{const img=document.querySelectorAll('[data-party-tray] img')[i];return img.complete&&img.naturalWidth>0;},{},index);}
  await page.$eval('[data-party-tray]:nth-of-type(2)',e=>e.scrollIntoView({block:'center'}));
  const before=await page.evaluate(()=>scrollY);await page.$eval('input[name=party-tray][value="1"]',e=>e.click());await page.$eval('input[name=party-size][value="1"]',e=>e.click());assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<2,'Choosing tray and quantity preserves viewport');
  await page.$eval('input[name=party-filling][value=beef]',e=>e.click());
  await page.waitForFunction(()=>document.querySelector('[data-catering-whatsapp]').href.includes('Beef')||document.querySelector('[data-catering-whatsapp]').href.includes('Carne'));
  const inquiry=new URL(await page.$eval('[data-catering-whatsapp]',e=>e.href));assert.ok(inquiry.searchParams.get('text').includes(locale==='es'?'Relleno: Carne de res':'Filling: Beef'));assert.ok((await page.$eval('[data-catering-inquiry] [aria-live]',e=>e.textContent)).includes(locale==='es'?'Carne de res':'Beef'));assert.equal(inquiry.hostname,'wa.me');assert.equal(inquiry.pathname,'/12394286900');assert.ok(inquiry.searchParams.get('text').includes(cms.data['catering-trays'].items[1].title));assert.ok(inquiry.searchParams.get('text').includes('100'));
  assert.ok(!inquiry.searchParams.get('text').includes('2027'),'Event details are optional');
  assert.equal(await page.$eval('#catering-event-date',e=>e.type),'date');assert.equal(await page.$eval('#catering-guests',e=>e.type),'number');
  await page.$eval('#catering-event-date',e=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'2027-02-20');e.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.type('#catering-guests','25');
  await page.waitForFunction(()=>document.querySelector('[data-catering-whatsapp]').href.includes('2027'));
  const eventMessage=new URL(await page.$eval('[data-catering-whatsapp]',e=>e.href)).searchParams.get('text');assert.match(eventMessage,/2027/);assert.match(eventMessage,/20/);assert.ok(eventMessage.includes(locale==='es'?'Número de personas: 25':'Number of guests: 25'));
  for(const invalid of ['0','2.5','-1']){await page.click('#catering-guests',{count:3});await page.keyboard.press('Backspace');await page.type('#catering-guests',invalid);assert.equal(await page.$eval('#catering-guests',e=>e.getAttribute('aria-invalid')),'true');assert.ok(await page.$('#catering-guests-error'));assert.equal(await page.$eval('[data-catering-whatsapp]',e=>e.hasAttribute('href')),false);}
  await page.click('#catering-guests',{count:3});await page.keyboard.press('Backspace');assert.equal(await page.$eval('#catering-guests',e=>e.hasAttribute('aria-invalid')),false);assert.ok(await page.$eval('[data-catering-whatsapp]',e=>e.hasAttribute('href')));await page.type('#catering-guests','25');
  assert.ok(await page.$$eval('[data-party-tray-builder] input:not(.sr-only)',es=>es.every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})),'Event fields fit the viewport');
  assert.match(await page.$eval('[data-catering-inquiry] [aria-live]',e=>e.textContent),/100/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const imageBoxes=await page.$$eval('[data-party-tray] img',es=>es.map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width>=p.width-2&&r.height>=p.height-2&&getComputedStyle(e.parentElement).overflow==='hidden';}));assert.ok(imageBoxes.every(Boolean),'Images fill their card media area');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await fs.mkdir(path.resolve('../../tmp/catering'),{recursive:true});if([1440,390].includes(width))await page.screenshot({path:path.resolve(`../../tmp/catering/page-${locale}-${width}.png`),fullPage:true});assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
