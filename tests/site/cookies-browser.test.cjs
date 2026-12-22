const{before,after,test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const base=process.env.COOKIE_TEST_BASE_URL||'http://127.0.0.1:3000',out=path.resolve('../../tmp/cookies_2026-12-08');let browser;
before(async()=>{browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});await fs.mkdir(out,{recursive:true});});after(async()=>browser?.close());
async function open(lang='es',width=1440){const context=await browser.createBrowserContext(),page=await context.newPage();await page.setViewport({width,height:900});await page.goto(base+'/'+lang,{waitUntil:'networkidle0'});await page.waitForSelector('[data-cookie-banner]');return{context,page};}
async function saved(page){return page.evaluate(()=>{const raw=document.cookie.split('; ').find(c=>c.startsWith('artisano_cookie_preferences='));return raw?JSON.parse(decodeURIComponent(raw.split('=').slice(1).join('='))):null;});}
async function settings(page){await page.evaluate(()=>[...document.querySelectorAll('footer button')].find(b=>/Preferencias de cookies|Cookie preferences/.test(b.textContent)).click());await page.waitForSelector('[data-cookie-dialog][open]');}
async function choose(page,text){await page.evaluate(text=>[...document.querySelectorAll('[data-cookie-dialog] button')].find(b=>b.textContent===text).click(),text);}
test('COOKIE-UI-01 first visit offers equal choices, accessible controls and responsive ES/EN layouts',async()=>{
 for(const lang of ['es','en'])for(const width of [320,390,768,1440]){const{context,page}=await open(lang,width);try{
  assert.equal(await saved(page),null);assert.equal(await page.$eval('[data-cookie-banner]',e=>e.getAttribute('aria-labelledby')),'cookie-banner-title');assert.ok(await page.$(`[data-cookie-banner] a[href="/${lang}/${lang==='es'?'privacidad':'privacy'}"]`));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const actions=await page.$$eval('[data-cookie-accept],[data-cookie-reject]',es=>es.map(e=>({height:e.getBoundingClientRect().height,bg:getComputedStyle(e).backgroundColor})));assert.ok(actions.every(a=>a.height>=44));assert.equal(actions[0].bg,actions[1].bg);
  if(width===390||width===1440)await page.screenshot({path:path.join(out,`banner-${lang}-${width}.png`)});
 }finally{await context.close();}}
});
test('COOKIE-UI-02 reject persists across pages/reload/language; footer reopens without resetting scroll',async()=>{
 const{context,page}=await open();try{await page.click('[data-cookie-reject]');await page.waitForSelector('[data-cookie-banner]',{hidden:true});assert.equal((await saved(page)).external,false);
 await page.reload({waitUntil:'networkidle0'});assert.equal(await page.$('[data-cookie-banner]'),null);await page.goto(base+'/en/about',{waitUntil:'networkidle0'});assert.equal(await page.$('[data-cookie-banner]'),null);
 await page.evaluate(()=>window.scrollTo({top:500,behavior:'instant'}));const top=await page.evaluate(()=>scrollY);await settings(page);await page.keyboard.press('Escape');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-top)<3);assert.equal((await saved(page)).external,false);
 await settings(page);await page.click('#cookie-external');await choose(page,'Save preferences');assert.equal((await saved(page)).external,true);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-top)<3);
 }finally{await context.close();}
});
test('COOKIE-UI-03 configure is opt-in; escape never records an unsaved choice; dialog traps keyboard focus',async()=>{
 const{context,page}=await open('es',390);try{await page.evaluate(()=>[...document.querySelectorAll('[data-cookie-banner] button')].find(b=>b.textContent==='Configurar').click());await page.waitForSelector('dialog[open]');assert.equal(await page.$eval('#cookie-external',e=>e.checked),false);
 for(let i=0;i<9;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)));}
 await page.click('#cookie-external');await page.keyboard.press('Escape');assert.equal(await saved(page),null);assert.ok(await page.$('[data-cookie-banner]'));
 await settings(page);assert.equal(await page.$eval('#cookie-external',e=>e.checked),false);await page.screenshot({path:path.join(out,'settings-es-390.png')});await choose(page,'Guardar preferencias');assert.equal((await saved(page)).external,false);
 }finally{await context.close();}
});
test('COOKIE-UI-04 corrupt/old cookies prompt again; unavailable browser storage never blocks the site',async()=>{
 const{context,page}=await open();try{await page.setCookie({name:'artisano_cookie_preferences',value:encodeURIComponent(JSON.stringify({version:0,external:true,updatedAt:Date.now()})),url:base});await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('[data-cookie-banner]');
 await page.evaluate(()=>Object.defineProperty(document,'cookie',{configurable:true,get(){throw Error('Storage blocked');},set(){throw Error('Storage blocked');}}));await page.click('[data-cookie-reject]');await page.waitForSelector('[data-cookie-banner]',{hidden:true});assert.ok((await page.$eval('[data-cookie-notice]',e=>e.textContent)).includes('pestaña'));assert.ok(await page.$('main h1'));
 }finally{await context.close();}
});
test('COOKIE-UI-05 maps SDK stays blocked until accepted; revocation reloads without reloading the SDK',async()=>{
 const{context,page}=await open();let loads=0;try{
 await page.setRequestInterception(true);page.on('request',r=>{if(r.url().startsWith('https://maps.googleapis.com/maps/api/js?')){loads++;return r.respond({contentType:'application/javascript',body:`class AddressWidget extends HTMLElement{constructor(){super();this.innerHTML='<input aria-label="Mock Google search">';}}customElements.define('gmp-place-autocomplete',AddressWidget);window.google={maps:{importLibrary:async()=>({PlaceAutocompleteElement:AddressWidget})}};window.artisanoMapsReady();`});}return r.continue();});
 await page.click('[data-cookie-reject]');await page.goto(base+'/es/tienda/arepa-queso',{waitUntil:'networkidle0'});await page.waitForFunction(()=>[...document.querySelectorAll('[data-purchase-box] button')].some(b=>!b.disabled&&b.textContent.includes('Añadir')));await page.click('[data-purchase-box] button[class*="primary"]');await page.waitForSelector('[data-purchase-box] [role=status]');await page.goto(base+'/es/checkout',{waitUntil:'networkidle0'});await page.waitForSelector('input[name=street]');assert.equal(loads,0);assert.equal(await page.$('gmp-place-autocomplete'),null);assert.ok((await page.$eval('main',e=>e.textContent)).includes('servicios externos'));
 await settings(page);await page.click('#cookie-external');await choose(page,'Guardar preferencias');await page.waitForSelector('gmp-place-autocomplete');assert.equal(loads,1);
 await settings(page);await page.click('#cookie-external');await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),choose(page,'Guardar preferencias')]);await page.waitForSelector('input[name=street]');assert.equal(loads,1);assert.equal((await saved(page)).external,false);assert.equal(await page.$('gmp-place-autocomplete'),null);assert.equal(await page.$('[data-cookie-banner]'),null);
 }finally{await context.close();}
});
