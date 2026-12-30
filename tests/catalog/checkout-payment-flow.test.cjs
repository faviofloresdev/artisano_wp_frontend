const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const id='22222222-2222-4222-8222-222222222222';
const sdk=`window.Stripe=function(){return{_registerWrapper(){},registerAppInfo(){},initCheckoutElementsSdk(){return{on(){},loadActions:async()=>({type:'success',actions:{getSession:()=>({livemode:false,currency:'usd',total:{total:{amount:'$19.20'}}}),confirm:async()=>({type:'success'})}}),createPaymentElement(){let root;const events={};return{on(name,fn){events[name]=fn;},mount(el){root=el;el.innerHTML='<div data-modeled-stripe-form style="padding:24px;border:1px solid #ddd;border-radius:8px"><label>Card number<input inputmode="numeric" placeholder="1234 1234 1234 1234" style="display:block;padding:12px;border:1px solid #ccc;width:100%"></label></div>';setTimeout(()=>events.ready?.(),10);},destroy(){if(root)root.innerHTML='';}};}};}};};`;

test('Continue to payment automatically opens a wide gateway, preserves summary, retries safely and cancels without restarting ES/EN desktop/mobile',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true}),out=path.resolve(__dirname,'../../../../tmp/checkout-payment-flow');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440])for(const failure of [false,true]){
  const page=await browser.newPage(),creations=[],errors=[];let active=false,resumes=0,cancels=0,quotes=0;
  await page.setViewport({width,height:1000});page.on('pageerror',e=>errors.push(e.message));
  const cart=()=>({version:1,currency:'USD',quantity:1,subtotalMinor:1000,ready:!active,...(active?{activePayment:{id,state:'pending'}}:{}),lines:[{variantId:id,productId:null,name:'Arepa de queso',image:null,quantity:1,unitPriceMinor:1000,lineTotalMinor:1000,available:true}]});
  await page.setRequestInterception(true);page.on('request',r=>{
   const url=new URL(r.url());if(url.hostname==='js.stripe.com')return r.respond({contentType:'application/javascript',body:sdk});if(!url.pathname.startsWith('/api/purchase/'))return r.continue();let status=200,data=cart();
   if(url.pathname.endsWith('/checkout/quote')){quotes++;data={id,cartVersion:1,currency:'USD',subtotalMinor:1000,shippingMinor:850,taxMinor:70,totalMinor:1920,canPay:true,provider:'stripe',testMode:true,blockers:[]};}
   else if(url.pathname==='/api/purchase/checkout/stripe'){creations.push(r.headers()['idempotency-key']);if(failure&&creations.length===1)return r.respond({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'STRIPE_UNAVAILABLE'}})});active=true;data={id,state:'pending',ui:'elements',clientSecret:'cs_test_synthetic_secret'};}
   else if(url.pathname.endsWith('/resume')){resumes++;data={id,state:'pending',ui:'elements',clientSecret:'cs_test_synthetic_secret'};}
   else if(url.pathname.endsWith('/cancel')){cancels++;active=false;data={id,state:'cancelled'};}
   return r.respond({status,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto(`http://127.0.0.1:3000/${locale}/checkout`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.waitForSelector('input[name=phone]');assert.equal(creations.length,0);assert.doesNotMatch(await page.$eval('main',e=>e.textContent),/datos ficticios|fictitious test|Simulación de pago|Payment simulation|Resultado de prueba|Test outcome/);
  assert.equal(await page.$eval('fieldset button.brand-cta',e=>e.textContent),locale==='es'?'Continuar al pago':'Continue to payment');
  for(const[name,value]of Object.entries({name:'Synthetic customer',email:'qa@example.invalid',phone:'2395550100',street:'123 Test Street',city:'Fort Myers',postalCode:'33901'}))await page.type(`[name=${name}]`,value);
  await page.click('fieldset button.brand-cta');
  if(failure){await page.waitForSelector('[data-stripe-payment] [role=alert]');assert.equal(creations.length,1);await page.$eval('[data-stripe-payment] button',e=>e.click());}
  await page.waitForSelector('[data-modeled-stripe-form]');assert.equal(quotes,1);assert.equal(creations.length,failure?2:1);if(failure)assert.equal(creations[0],creations[1]);assert.equal(resumes,1);assert.equal(await page.$('aside [data-stripe-payment]'),null);
  await page.waitForSelector('[data-purchase-legal]');const legal=await page.$eval('[data-purchase-legal]',e=>({text:e.textContent,links:[...e.querySelectorAll('a')].map(a=>({href:new URL(a.href).pathname+new URL(a.href).hash,target:a.target,rel:a.rel}))}));assert.equal(legal.links.length,3);assert.ok(legal.links.every(a=>a.target==='_blank'&&a.rel.includes('noopener')));assert.ok(legal.links[0].href===`/${locale}/${locale==='es'?'terminos-y-condiciones':'terms'}`);assert.ok(legal.links[1].href.endsWith('#shipping'));assert.ok(legal.links[2].href===`/${locale}/${locale==='es'?'privacidad':'privacy'}`);assert.match(legal.text,/newsletter/);
  assert.equal(await page.$$eval('aside dl>div',es=>es.length),4);assert.ok(!/Revisar entrega|Check delivery/.test(await page.$eval('main',e=>e.textContent)));
  if(width===1440){const boxes=await page.evaluate(()=>{const a=document.querySelector('[data-stripe-payment]').getBoundingClientRect(),b=document.querySelector('aside').getBoundingClientRect();return{left:a.left,right:a.right,width:a.width,summary:b.left};});assert.ok(boxes.right<=boxes.summary&&boxes.width>500);}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));if(!failure)await page.screenshot({path:path.join(out,`${locale}-${width}.png`),fullPage:true});
  if(!failure){await page.reload({waitUntil:'networkidle0'});await page.waitForSelector('[data-modeled-stripe-form]');assert.equal(creations.length,1);}
  await page.$eval('[data-cancel-payment]',e=>e.click());await page.waitForSelector('input[name=phone]');await page.waitForFunction(()=>!document.querySelector('[data-stripe-payment]'));assert.equal(cancels,1);assert.equal(creations.length,failure?2:1,'Cancel returns to delivery without creating a new session');assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
