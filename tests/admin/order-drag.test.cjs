const {test}=require('node:test'),assert=require('node:assert/strict'),p=require('puppeteer-core'),path=require('node:path');
const id='10000000-0000-4000-8000-000000000002',other='10000000-0000-4000-8000-000000000003';
const progress=()=>({state:'pending',version:1,trackingNumber:null,shippedAt:null,deliveredAt:null});
async function start(browser,{lost=false,conflict=false}={}){
 const page=await browser.newPage(),commands=[],receipts=new Map(),state={progress:progress(),lost,conflict};await page.setViewport({width:1440,height:1000});await page.setDragInterception(true);await page.setRequestInterception(true);
 page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();let data,status=200;
  if(u.pathname.endsWith('/session'))data={name:'QA drag',role:'administrator',capabilities:[{action:'order.read',locales:['es','en']},{action:'order.transition',locales:['en']}]};
  else if(u.pathname.endsWith('/options'))data={customers:[],offers:[]};
  else if(u.pathname.endsWith('/transition')){
   const body=JSON.parse(req.postData());commands.push(body);assert.equal(body.locale,'en');
   if(state.conflict){state.conflict=false;state.progress={...state.progress,state:'preparing',version:2};status=409;data={error:{code:'ORDER_VERSION_CONFLICT'}};}
   else if(receipts.has(body.requestId))data=receipts.get(body.requestId);
   else{assert.equal(body.version,state.progress.version);state.progress={...state.progress,state:body.target,version:body.version+1,trackingNumber:body.trackingNumber||state.progress.trackingNumber};data={id,fulfillment:state.progress};receipts.set(body.requestId,data);if(state.lost){state.lost=false;return req.abort('failed');}}
  }else if(u.pathname.endsWith('/orders')){
   const template={state:'paid',source:'web',customerName:'QA customer',totalMinor:6628,channel:'web',createdAt:'2026-12-15T12:00:00Z'};
   data={items:u.searchParams.get('locale')==='en'?[{...template,id,fulfillment:state.progress}]:[{...template,id:other,fulfillment:progress()},{...template,id:'unpaid',state:'review',fulfillment:null},{...template,id:'cancelled',state:'cancelled',fulfillment:null}]};
  }else throw Error('Unexpected staff route '+u.pathname);
  await req.respond({status,contentType:'application/json',body:JSON.stringify(status===200?{data}:data)});
 });
 await page.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await page.waitForSelector('.workspace-sidebar');await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Pedidos y ventas').click());await page.waitForSelector(`[data-order-id="${id}"]`);
 return{page,commands,state};
}
async function drag(page,target){const card=await page.$(`[data-order-id="${id}"]`),column=await page.$(`[data-order-column=${target}]`);await column.evaluate(e=>e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));await card.dragAndDrop(column,{delay:80});}
const dialog=page=>page.waitForFunction(()=>document.querySelector('[data-order-move]')?.open);
async function submit(page){await page.click('[data-order-move] button[type=submit]');}
test('Real mouse drag enforces valid stages, confirms changes, retries a lost committed response once and requires dispatch tracking',{timeout:90000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const{page,commands,state}=await start(browser,{lost:true});
  assert.equal(await page.$eval(`[data-order-id="${id}"]`,e=>e.draggable),true);
  for(const value of [other,'unpaid','cancelled'])assert.equal(await page.$eval(`[data-order-id="${value}"]`,e=>e.draggable),false);
  await drag(page,'shipped');assert.equal(await page.$('[data-order-move]'),null);assert.equal(commands.length,0);
  await drag(page,'preparing');await dialog(page);assert.equal(commands.length,0,'Drop must wait for confirmation');
  await page.click('[data-order-move] button[aria-label=Cerrar]');assert.equal(commands.length,0,'Cancelling must not write');
  await drag(page,'preparing');await dialog(page);await page.screenshot({path:path.resolve(__dirname,'../../../../tmp/order-drag-confirm.png')});
  await page.type('#move-note','QA dispatch preparation');await submit(page);await page.waitForSelector('[data-order-move] [role=alert]');
  assert.ok(await page.$(`[data-order-column=pending] [data-order-id="${id}"]`),'Unconfirmed response must not move the card');
  await page.click('[data-order-move] button[aria-label=Cerrar]');await page.waitForFunction(()=>!document.querySelector('[data-order-move]').open);
  await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Reintentar cambio').click());await dialog(page);
  assert.equal(await page.$eval('#move-note',e=>e.value),'QA dispatch preparation');
  await page.$eval('[data-order-move] form',form=>{form.requestSubmit();form.requestSubmit();});
  await page.waitForSelector(`[data-order-column=preparing] [data-order-id="${id}"]`);assert.equal(commands.length,2);assert.deepEqual(commands[0],commands[1]);assert.equal(state.progress.version,2);
  await drag(page,'shipped');await dialog(page);await submit(page);assert.equal(commands.length,2,'Tracking is required');
  assert.equal(await page.$eval('#move-tracking',e=>e.value),'');await page.type('#move-tracking','ABC');assert.equal(await page.$eval('#move-tracking',e=>e.checkValidity()),false);await page.$eval('#move-tracking',e=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.click('#move-tracking',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#move-tracking','1Z999AA10123456784');assert.equal(await page.$eval('#move-tracking',e=>e.checkValidity()),true);await submit(page);await page.waitForSelector(`[data-order-column=shipped] [data-order-id="${id}"]`);assert.equal(commands[2].trackingNumber,'1Z999AA10123456784');assert.equal(commands[2].version,2);
  await drag(page,'cancelled');assert.equal(await page.$('[data-order-move]'),null,'Dispatched orders cannot be cancelled by dragging');assert.equal(commands.length,3);
  await page.setViewport({width:390,height:1000});await page.$eval(`[data-order-id="${id}"]`,e=>e.scrollIntoView({inline:'nearest',block:'nearest',behavior:'instant'}));
  await page.evaluate(id=>[...document.querySelector(`[data-order-id="${id}"]`).querySelectorAll('button')].find(e=>e.textContent.trim()==='Entregar').click(),id);await dialog(page);await submit(page);
  await page.waitForSelector(`[data-order-column=delivered] [data-order-id="${id}"]`);assert.equal(state.progress.version,4);assert.equal(await page.$eval(`[data-order-id="${id}"]`,e=>e.draggable),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.reload({waitUntil:'networkidle0'});await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Pedidos y ventas').click());await page.waitForSelector(`[data-order-column=delivered] [data-order-id="${id}"]`);await page.close();
 }finally{await browser.close();}
});
test('Pending and preparing orders drag to cancellation with mandatory reason, optional stock and unchanged payment',{timeout:60000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  for(const source of ['pending','preparing']){
   const{page,commands}=await start(browser);
   if(source==='preparing'){await drag(page,'preparing');await dialog(page);await submit(page);await page.waitForSelector(`[data-order-column=preparing] [data-order-id="${id}"]`);}
   const count=commands.length;
   await drag(page,'cancelled');await dialog(page);assert.equal(commands.length,count);
   await submit(page);assert.equal(commands.length,count,'Cancellation requires a reason');
   assert.equal(await page.$eval('[data-order-move] input[type=checkbox]',e=>e.checked),false);
   await page.click('[data-order-move] button[aria-label=Cerrar]');assert.equal(commands.length,count,'Dismiss does not cancel');
   await drag(page,'cancelled');await dialog(page);await page.type('#move-note','Customer requested cancellation');
   if(source==='preparing')await page.click('[data-order-move] input[type=checkbox]');
   await submit(page);await page.waitForSelector(`[data-order-column=cancelled] [data-order-id="${id}"]`);
   const command=commands.at(-1);assert.equal(command.target,'cancelled');assert.equal(command.restock,source==='preparing');assert.equal(command.note,'Customer requested cancellation');
   assert.equal(await page.$eval(`[data-order-id="${id}"] [data-payment]`,e=>e.dataset.payment),'paid');
   assert.equal(await page.$eval(`[data-order-id="${id}"]`,e=>e.draggable),false);await page.close();
  }
 }finally{await browser.close();}
});
test('Concurrent version conflict refreshes the board and cannot silently overwrite another operator',{timeout:45000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{const{page,commands}=await start(browser,{conflict:true});await drag(page,'preparing');await dialog(page);await submit(page);await page.waitForSelector('[data-order-move] [role=alert]');assert.equal(commands.length,1);assert.equal(await page.$('[data-order-move] button[type=submit]'),null);assert.ok(await page.$(`[data-order-column=preparing] [data-order-id="${id}"]`));await page.click('[data-order-move] button[aria-label=Cerrar]');assert.equal(await page.$('[data-order-move]'),null);await page.close();}finally{await browser.close();}
});
