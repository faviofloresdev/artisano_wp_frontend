const{test}=require('node:test'),assert=require('node:assert/strict'),p=require('puppeteer-core');
const id='22222222-2222-4222-8222-222222222222';
test('Public checkout and confirmation have no demo controls or test copy; unavailable provider cannot simulate payments',{timeout:90000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});let simulations=0;
  const cart={version:1,currency:'USD',quantity:1,subtotalMinor:1000,ready:true,lines:[{variantId:id,name:'Arepa',quantity:1,lineTotalMinor:1000,unitPriceMinor:1000,available:true}]};
  await page.setRequestInterception(true);page.on('request',r=>{const url=new URL(r.url());if(!url.pathname.startsWith('/api/purchase/'))return r.continue();let data=cart;
   if(url.pathname.endsWith('/checkout/simulate'))simulations++;
   if(url.pathname.endsWith('/checkout/quote'))data={id,cartVersion:1,currency:'USD',subtotalMinor:1000,shippingMinor:850,taxMinor:70,totalMinor:1920,canPay:true,testMode:true,blockers:[]};
   if(url.pathname.includes('/orders/'))data={...cart,id,state:'paid',mode:'stripe_test',subtotalMinor:1000,shippingMinor:850,taxMinor:70,totalMinor:1920,address:{name:'QA customer',street:'123 Test Street',city:'Miami',state:'FL',postalCode:'33101'}};
   return r.respond({contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto(`http://127.0.0.1:3000/${locale}/checkout`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  for(const[name,value]of Object.entries({name:'QA customer',email:'qa@example.invalid',street:'123 Test Street',city:'Miami',postalCode:'33101'}))await page.type(`[name=${name}]`,value);
  await page.click('fieldset button.brand-cta');await page.waitForSelector('aside [role=status]');assert.equal(await page.$('aside button'),null);assert.equal(simulations,0);
  assert.doesNotMatch(await page.$eval('main',e=>e.textContent),/fictici|fictitious|simula|de prueba|test outcome/i);
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'pedido':'order'}?id=${id}`,{waitUntil:'networkidle0'});
  await page.waitForFunction(()=>/completada|completed/.test(document.querySelector('main h1')?.textContent||''));
  assert.doesNotMatch(await page.$eval('main',e=>e.textContent),/fictici|fictitious|simula|de prueba|test purchase|test reference|test address|test summary|test shipping/i);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }}finally{await browser.close();}
});
