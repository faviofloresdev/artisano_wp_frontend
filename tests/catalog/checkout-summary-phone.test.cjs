const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Cart/checkout show calculated amounts only; US phone mask supports paste, editing, validation and quote recovery ES/EN mobile/desktop',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});let quotes=0;
  const cart={version:1,currency:'USD',quantity:1,subtotalMinor:1000,ready:true,lines:[{variantId:'22222222-2222-4222-8222-222222222222',productId:null,slug:null,name:'Synthetic product',image:null,quantity:1,unitPriceMinor:1000,lineTotalMinor:1000,available:true}]};
  await page.setRequestInterception(true);page.on('request',r=>{const url=new URL(r.url());if(!url.pathname.startsWith('/api/purchase/'))return r.continue();let status=200,body={data:cart};if(url.pathname.endsWith('/checkout/quote')){quotes++;status=quotes===1?503:200;body=quotes===1?{error:{code:'PURCHASE_UNAVAILABLE'}}:{data:{cartVersion:1,currency:'USD',subtotalMinor:1000,shippingMinor:0,taxMinor:0,totalMinor:1000,canPay:true,provider:'stripe',id:'22222222-2222-4222-8222-222222222222',testMode:true,blockers:[]}};}return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});});
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'carrito':'cart'}`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.waitForSelector('[data-cart-line]');
  assert.equal(await page.$$eval('aside dl>div',es=>es.length),1);assert.ok(!/En el siguiente paso|At the next step/.test(await page.$eval('aside',e=>e.textContent)));
  await page.goto(`http://127.0.0.1:3000/${locale}/checkout`,{waitUntil:'networkidle0'});await page.waitForSelector('input[name=phone]');assert.equal(await page.$$eval('aside dl>div',es=>es.length),1);
  for(const [name,value]of Object.entries({name:'Synthetic user',email:'synthetic@example.invalid',street:'123 Test Street',city:'Miami',postalCode:'33101'}))await page.type(`[name=${name}]`,value);
  await page.type('[name=phone]','2394286900');assert.equal(await page.$eval('[name=phone]',e=>e.value),'(239) 428-6900');assert.equal(await page.$eval('[name=phone]',e=>e.validity.valid),true);
  await page.$eval('[name=phone]',e=>e.setSelectionRange(10,10));await page.keyboard.press('Backspace');assert.equal(await page.$eval('[name=phone]',e=>e.value.replace(/\D/g,'').length),9);assert.equal(await page.$eval('[name=phone]',e=>e.validity.valid),false);
  await page.evaluate(()=>document.querySelector('input[name=phone]').form.requestSubmit());assert.equal(quotes,0,'Incomplete optional phone blocks submission when provided');
  await page.focus('[name=phone]');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.keyboard.sendCharacter('+1 (239) 428-6900');assert.equal(await page.$eval('[name=phone]',e=>e.value),'(239) 428-6900');
  await page.$eval('[name=phone]',e=>e.setSelectionRange(6,9));await page.keyboard.type('555');assert.equal(await page.$eval('[name=phone]',e=>e.value),'(239) 555-6900');
  await page.click('fieldset button.brand-cta');await page.waitForSelector('form [role=alert]');assert.equal(await page.$eval('[name=phone]',e=>e.value),'(239) 555-6900');assert.equal(await page.$$eval('aside dl>div',es=>es.length),1);
  await page.click('fieldset button.brand-cta');await page.waitForFunction(()=>document.querySelectorAll('aside dl>div').length===4);assert.equal(quotes,2);assert.equal(await page.$$eval('aside dd',es=>es.filter(e=>e.textContent==='$0.00').length),2,'Calculated zero values are displayed');
  assert.ok(await page.$('[data-stripe-payment]'));assert.ok(!/Modo de prueba|Test mode|Todos los importes|All amounts and orders/.test(await page.$eval('aside',e=>e.textContent)));assert.equal(await page.$eval('[data-stripe-payment] a',e=>new URL(e.href).pathname),locale==='es'?'/es/contacto':'/en/contact');
  await page.focus('[name=phone]');await page.keyboard.press('Backspace');await page.waitForFunction(()=>document.querySelectorAll('aside dl>div').length===1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }}finally{await browser.close();}
});
