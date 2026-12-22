const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Real local checkout accepts another Florida ZIP through the browser without charging or consuming inventory',{timeout:60000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setRequestInterception(true);page.on('request',r=>new URL(r.url()).pathname==='/api/purchase/checkout/stripe'?r.respond({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'STRIPE_UNAVAILABLE'}})}):r.continue());const response=await fetch('http://127.0.0.1:18338/api/v1/catalog/products?locale=es&inStock=true&pageSize=1');assert.equal(response.status,200);const product=(await response.json()).data[0];assert.ok(product);
  await page.goto('http://127.0.0.1:3000/es/tienda/'+product.slug,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  await page.waitForFunction(()=>document.querySelector('[data-purchase-box] button[class*="primary"]')?.disabled===false);await page.click('[data-purchase-box] button[class*="primary"]');await page.waitForSelector('[data-purchase-box] [role=status]');
  await page.goto('http://127.0.0.1:3000/es/checkout',{waitUntil:'networkidle0'});await page.waitForSelector('input[name=postalCode]');
  for(const[name,value]of Object.entries({name:'QA Florida checkout',email:'qa-florida@example.invalid',phone:'2395550100',street:'123 Test Street',city:'Fort Myers',postalCode:'33901'}))await page.type(`[name=${name}]`,value);
  const quoteResponse=page.waitForResponse(r=>r.url().includes('/api/purchase/checkout/quote?')&&r.request().method()==='POST');await page.click('fieldset button.brand-cta');const quote=await quoteResponse,body=await quote.json();assert.equal(quote.status(),200,JSON.stringify(body));assert.ok(body.data.id);assert.equal(typeof body.data.totalMinor,'number');
  assert.ok(!/Por ahora solo hacemos entregas/.test(await page.$eval('main',e=>e.textContent)));
  await page.goto('http://127.0.0.1:3000/es/carrito',{waitUntil:'networkidle0'});await page.waitForSelector('[data-cart-line]');await page.$eval('[data-cart-line] button[class*="remove"]',e=>e.click());await page.waitForFunction(()=>!document.querySelector('[data-cart-line]'));
 }finally{await browser.close();}
});
