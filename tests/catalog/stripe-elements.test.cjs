const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
const id='22222222-2222-4222-8222-222222222222';
const sdk=`window.Stripe=function(key,options){window.sdkLocale=options.locale;return{_registerWrapper(){},registerAppInfo(){},initCheckoutElementsSdk(config){window.elementsAppearance=config.elementsOptions.appearance;let first=true;return{on(){},loadActions:async()=>{window.loads=(window.loads||0)+1;if(window.loads===1)return{type:'error',error:{message:'SDK unavailable'}};return{type:'success',actions:{getSession(){window.totalReads=(window.totalReads||0)+1;return{livemode:false,currency:'usd',total:{total:{amount:'$19.20'}}};},async confirm(opts){window.confirms=(window.confirms||0)+1;window.confirmOptions=opts;return new Promise((resolve,reject)=>window.finishPayment=(mode)=>mode==='throw'?reject(Error('Offline')):resolve(mode==='decline'?{type:'error',error:{message:'Card declined'}}:{type:'success'}));}}};},createPaymentElement(opts){window.elementLayout=opts.layout;const handlers={};let root;return{on(e,fn){handlers[e]=fn;},mount(el){root=el;el.innerHTML='<div data-modeled-payment-element style="padding:20px;border:1px solid #ddd;border-radius:8px"><label>Card details<input placeholder="1234 1234 1234 1234" style="display:block;width:100%;padding:12px"></label></div>';setTimeout(()=>handlers.ready?.(),10);},destroy(){window.destroyed=(window.destroyed||0)+1;if(root)root.innerHTML='';}};}};}};};`;
test('Payment Element retries loading, displays provider total, handles decline/offline, blocks double submission/cancel, and confirms ES/EN desktop/mobile',{timeout:100000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),errors=[];let cancels=0;
  page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000});
  await page.setRequestInterception(true);page.on('request',r=>{const u=new URL(r.url());if(u.hostname==='js.stripe.com')return r.respond({contentType:'application/javascript',body:sdk});if(!u.pathname.startsWith('/api/purchase/'))return r.continue();
   let data={version:1,currency:'USD',quantity:1,subtotalMinor:1000,ready:false,lines:[{variantId:id,name:'Arepa',quantity:1,lineTotalMinor:1000,unitPriceMinor:1000,available:true}],activePayment:{id,state:'pending'}};
   if(u.pathname.endsWith('/resume'))data={id,state:'pending',ui:'elements',clientSecret:'cs_test_synthetic_secret'};
   if(u.pathname.endsWith('/cancel'))cancels++;
   if(u.pathname.includes('/orders/'))data={id,state:'paid',mode:'stripe_test',subtotalMinor:1000,shippingMinor:850,taxMinor:70,totalMinor:1920,lines:[],address:{name:'QA',street:'Test',city:'Miami',state:'FL',postalCode:'33101'}};
   return r.respond({contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto(`http://127.0.0.1:3000/${locale}/checkout`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.waitForSelector('[data-stripe-elements] [role=alert]');
  assert.equal(await page.$eval('[data-stripe-elements] form',e=>e.hidden),true);await page.click('[data-stripe-elements] [role=alert] button');await page.waitForSelector('[data-modeled-payment-element]');await page.waitForSelector('[data-stripe-elements] form button[type=submit]');
  assert.equal(await page.$eval('[data-stripe-elements] button[type=submit]',e=>e.textContent.trim()),`${locale==='es'?'Pagar':'Pay'} $19.20`);assert.equal(await page.evaluate(()=>sdkLocale),locale);assert.equal(await page.evaluate(()=>elementsAppearance.variables.colorPrimary),'#b20d25');assert.equal(await page.evaluate(()=>elementLayout),'tabs');assert.ok(await page.evaluate(()=>totalReads>0));
  for(const mode of ['decline','throw','success']){
   await page.$eval('[data-stripe-elements] form',form=>{form.requestSubmit();form.requestSubmit();});await page.waitForFunction(()=>typeof window.finishPayment==='function');
   assert.equal(await page.$eval('[data-cancel-payment]',e=>e.disabled),true);assert.equal(await page.$eval('[data-stripe-elements] button[type=submit]',e=>e.disabled),true);
   await page.evaluate(mode=>{window.finishPayment(mode);delete window.finishPayment;},mode);
   if(mode!=='success'){await page.waitForSelector('[data-stripe-elements] form [role=alert]');await page.waitForFunction(()=>!document.querySelector('[data-stripe-elements] button[type=submit]').disabled);assert.equal(new URL(page.url()).pathname,`/${locale}/checkout`);assert.ok(await page.$('[data-stripe-elements] form button[type=button]'));}
   else await page.waitForFunction(()=>/\/(pedido|order)$/.test(location.pathname));
  }
  assert.equal(await page.evaluate(()=>confirms),3);assert.equal(await page.evaluate(()=>confirmOptions.redirect),'if_required');assert.equal(cancels,0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
