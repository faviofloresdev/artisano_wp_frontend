// Actual checkout UI; Google SDK and purchase HTTP responses are modeled. No Google quota or business inventory consumed.
const{before,after,test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');let browser;
const base='http://127.0.0.1:3000',id='22222222-2222-4222-8222-222222222222';
before(async()=>browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}));after(async()=>browser?.close());
async function open(locale,width,failure=false){
 const context=await browser.createBrowserContext(),page=await context.newPage();await page.setViewport({width,height:1000});let loads=0;const quotes=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setRequestInterception(true);page.on('request',r=>{
  const u=new URL(r.url());if(u.hostname==='maps.googleapis.com'&&u.pathname==='/maps/api/js'){loads++;if(failure&&loads===1)return r.abort('failed');return r.respond({contentType:'application/javascript',body:`class AddressWidget extends HTMLElement{constructor(){super();this.innerHTML='<input aria-label="Modeled address search">';}}customElements.define('gmp-place-autocomplete',AddressWidget);window.google={maps:{importLibrary:async()=>({PlaceAutocompleteElement:AddressWidget})}};window.artisanoMapsReady();`});}
  if(u.hostname.endsWith('googleapis.com'))return r.abort('blockedbyclient');
  if(!u.pathname.startsWith('/api/purchase/'))return r.continue();
  let data={version:1,currency:'USD',quantity:1,subtotalMinor:1000,ready:true,lines:[{variantId:id,name:'Arepa',quantity:1,lineTotalMinor:1000,unitPriceMinor:1000,available:true}]};
  if(u.pathname.endsWith('/checkout/quote')){quotes.push(JSON.parse(r.postData()));data={cartVersion:1,currency:'USD',subtotalMinor:1000,shippingMinor:850,taxMinor:70,totalMinor:1920,canPay:false,blockers:[]};}
  return r.respond({contentType:'application/json',body:JSON.stringify({data})});
 });
 await page.goto(`${base}/${locale}/checkout`,{waitUntil:'networkidle0'});await page.waitForSelector('[data-cookie-accept]');await page.click('[data-cookie-accept]');await page.waitForSelector('[name=street]');return{context,page,quotes,errors,loads:()=>loads};
}
async function select(page,state='FL',incomplete=false){await page.evaluate((state,incomplete)=>{
 const components=[['country','United States','US'],['route','Example Street'],['street_number','123'],['administrative_area_level_1',state,state],...(!incomplete?[['locality','Miami'],['postal_code','33101']]:[])].map(([type,longText,shortText])=>({types:[type],longText,shortText:shortText||longText}));
 const e=new Event('gmp-select');e.placePrediction={toPlace:()=>({addressComponents:components,fetchFields:async()=>{}})};document.querySelector('gmp-place-autocomplete').dispatchEvent(e);
 },state,incomplete);await page.waitForFunction(()=>document.querySelector('[name=street]').value==='123 Example Street');}

test('Maps request denied removes failed widget, preserves manual entry/quote and ignores late responses without automatic retries ES/EN desktop/mobile',{timeout:90000},async()=>{
 for(const locale of ['es','en'])for(const width of [390,1440]){const t=await open(locale,width);const{page}=t;try{
  await page.waitForSelector('gmp-place-autocomplete');for(const[name,value]of Object.entries({name:'QA',email:'qa@example.invalid'}))await page.type(`[name=${name}]`,value);
  await select(page);await page.click('fieldset button.brand-cta');await page.waitForFunction(()=>document.querySelectorAll('aside dl>div').length===4);assert.equal(t.quotes.length,1);
  await page.evaluate(()=>{window.failedWidget=document.querySelector('gmp-place-autocomplete');const e=new Event('gmp-select');e.placePrediction={toPlace:()=>({addressComponents:[{types:['route'],longText:'Old Street'},{types:['country'],shortText:'US'}],fetchFields:()=>new Promise(r=>window.finishAddress=r)})};window.failedWidget.dispatchEvent(e);window.failedWidget.dispatchEvent(new Event('gmp-error'));});
  await page.waitForFunction(()=>!document.querySelector('gmp-place-autocomplete'));assert.equal(await page.evaluate(()=>failedWidget.disabled),true);
  const status=await page.$eval('[data-address-search] [role=status]',e=>e.textContent);assert.match(status,/no está disponible|unavailable/);
  await page.focus('[name=street]');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.type('[name=street]','456 Manual Street');
  await page.evaluate(async()=>{window.finishAddress();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.failedWidget.dispatchEvent(new Event('gmp-error'));});
  assert.equal(await page.$eval('[name=street]',e=>e.value),'456 Manual Street');assert.equal(await page.$eval('[name=city]',e=>e.value),'Miami');assert.equal(await page.$eval('[data-address-search] [role=status]',e=>e.textContent),status);
  await page.click('fieldset button.brand-cta');await page.waitForFunction(()=>document.querySelectorAll('aside dl>div').length===4);assert.equal(t.quotes.length,2);assert.equal(t.quotes[1].address.street,'456 Manual Street');assert.equal(t.loads(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(t.errors,[]);
 }finally{await t.context.close();}}
});
test('SDK failure keeps manual fields and retries only on explicit click, then supports fresh incomplete selections ES/EN',{timeout:60000},async()=>{
 for(const locale of ['es','en']){const t=await open(locale,390,true),{page}=t;try{
  await page.waitForSelector('[data-address-search] button');await page.type('[name=street]','Manual address');assert.equal(t.loads(),1);
  await page.click('[data-address-search] button');await page.waitForSelector('gmp-place-autocomplete');assert.equal(t.loads(),2);assert.equal(await page.$eval('[name=street]',e=>e.value),'Manual address');
  await select(page,'CA');assert.equal(await page.$eval('[name=state]',e=>e.value),'CA');await select(page,'FL',true);await page.waitForFunction(()=>document.querySelector('[name=postalCode]').value==='');assert.equal(await page.$eval('[name=city]',e=>e.value),'');assert.deepEqual(t.errors,[]);
 }finally{await t.context.close();}}
});
