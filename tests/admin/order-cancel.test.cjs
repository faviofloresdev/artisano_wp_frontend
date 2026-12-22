const {test}=require('node:test'),assert=require('node:assert/strict'),p=require('puppeteer-core'),path=require('node:path');
const id='10000000-0000-4000-8000-000000000002';
async function click(page,label){await page.evaluate(label=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===label).click(),label);}
test('Cancellation action validates reason, keeps payment separate and retries stock decision without duplicating ES/EN desktop/mobile',{timeout:90000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const page=await browser.newPage(),commands=[];let current={state:'pending',version:1,trackingNumber:null,shippedAt:null,deliveredAt:null},receipt,lost=true;await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();let data;
   if(u.pathname.endsWith('/session'))data={name:'QA admin',role:'administrator',capabilities:[{action:'order.read',locales:['es','en']},{action:'order.transition',locales:['es','en']}]};
   else if(u.pathname.endsWith('/options'))data={customers:[],offers:[]};
   else if(u.pathname.endsWith('/transition')){const body=JSON.parse(req.postData());commands.push(body);assert.equal(body.locale,'en');assert.equal(body.target,'cancelled');assert.equal(body.restock,true);assert.equal(body.note,'QA customer requested cancellation');current={...current,state:'cancelled',version:2};receipt??={id,fulfillment:current};if(lost){lost=false;return req.abort('failed');}data=receipt;}
   else if(u.pathname.endsWith('/orders'))data={items:u.searchParams.get('locale')==='en'?[{id,state:'paid',source:'web',fulfillment:current,customerName:'QA buyer',totalMinor:6628,channel:'web',createdAt:'2026-12-15T12:00:00Z'}]:[]};
   else data={id,state:'paid',source:'web',channel:'web',customer:{name:'QA buyer',email:'qa@example.invalid'},address:{name:'QA buyer',street:'QA street',city:'Naples',state:'FL',postalCode:'34109',country:'US',phone:'',line2:''},lines:[],subtotalMinor:5400,shippingMinor:850,taxMinor:378,totalMinor:6628,createdAt:'2026-12-15T12:00:00Z',fulfillment:current,history:current.state==='cancelled'?[{action:'fulfillment.cancelled',actorId:'qa-admin',createdAt:'2026-12-15T12:01:00Z',data:{to:'cancelled',note:'QA customer requested cancellation',restocked:true,actorName:'QA admin'}}]:[]};
   await req.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});await click(page,locale==='es'?'Pedidos y ventas':'Orders and sales');await page.waitForSelector('[data-order-row]');await click(page,locale==='es'?'Ver pedido':'View order');await page.waitForSelector('[data-sale-receipt]');await click(page,locale==='es'?'Cancelar pedido':'Cancel order');await page.waitForFunction(()=>document.querySelector('[data-order-move]')?.open);
  assert.equal(await page.$eval('[data-order-move] input[type=checkbox]',e=>e.checked),false);
  await page.click('[data-order-move] button[type=submit]');assert.equal(commands.length,0,'Reason is required');
  await page.type('#move-note','   ');await page.click('[data-order-move] button[type=submit]');assert.equal(commands.length,0,'Whitespace is not a reason');assert.equal(await page.$eval('#move-note',e=>e.validity.valid),false);await page.focus('#move-note');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');
  await page.type('#move-note','QA customer requested cancellation');await page.click('[data-order-move] input[type=checkbox]');
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/order-cancel-${locale}-${width}.png`)});
  await page.click('[data-order-move] button[type=submit]');await page.waitForSelector('[data-order-move] [role=alert]');await page.click('[data-order-move] button[aria-label]');
  await click(page,locale==='es'?'Resolver cancelación':'Resolve cancellation');await page.waitForFunction(()=>document.querySelector('[data-order-move]')?.open);assert.equal(await page.$eval('#move-note',e=>e.value),'QA customer requested cancellation');assert.equal(await page.$eval('[data-order-move] input[type=checkbox]',e=>e.checked),true);
  await page.click('[data-order-move] button[type=submit]');await page.waitForFunction(()=>!document.querySelector('[data-order-move]'));assert.equal(commands.length,2);assert.deepEqual(commands[0],commands[1]);
  assert.equal(await page.$eval('[data-order-payment] [data-payment]',e=>e.dataset.payment),'paid');
  await click(page,locale==='es'?'Seguimiento':'Delivery');assert.equal(await page.$('[data-order-fulfillment] form'),null);assert.ok((await page.$eval('[data-order-fulfillment]',e=>e.textContent)).match(/cancelado|cancelled/i));
  await click(page,locale==='es'?'Actividad y correos':'Activity and emails');await page.waitForFunction(()=>document.querySelector('#order-panel-activity')?.textContent.includes('QA customer requested cancellation'));
  await click(page,locale==='es'?'Volver a pedidos':'Back to orders');await page.waitForSelector('[data-order-column=cancelled] [data-order-row]');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }}finally{await browser.close();}
});
