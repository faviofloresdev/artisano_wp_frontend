const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),path=require('node:path');
const id='10000000-0000-4000-8000-000000000001';
async function click(page,text){const b=await page.evaluateHandle(text=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===text),text);assert.ok(b.asElement(),text);await b.evaluate(e=>e.click());await b.dispose();}
async function start(browser,locale,width,{reader=false,conflict=false,paginated=false}={}){
 const page=await browser.newPage(),commands=[],receipts=new Map(),state={archived:false,version:0,lost:!conflict,conflict};await page.setViewport({width,height:1000});await page.setRequestInterception(true);
 const archive=()=>({archived:state.archived,version:state.version,archivedAt:state.archived?'2026-12-15T12:00:00Z':null,archivedBy:state.archived?'qa':null,archivedByName:state.archived?'QA admin':null});
 const fulfillment={state:'preparing',version:3,trackingNumber:null,shippedAt:null,deliveredAt:null};
 page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();let data,status=200;
  if(u.pathname.endsWith('/session'))data={name:'QA archive',role:reader?'viewer':'administrator',capabilities:[{action:'order.read',locales:['es','en']},...(!reader?[{action:'order.transition',locales:['en']}]:[])]};
  else if(u.pathname.endsWith('/options'))data={customers:[],offers:[]};
  else if(u.pathname.endsWith('/archive')){
   const body=JSON.parse(req.postData());commands.push(body);assert.equal(body.locale,'en');
   if(state.conflict){state.conflict=false;state.archived=true;state.version=1;return req.respond({status:409,contentType:'application/json',body:JSON.stringify({error:{code:'ORDER_ARCHIVE_VERSION_CONFLICT'}})});}
   if(receipts.has(body.requestId))data=receipts.get(body.requestId);
   else{assert.equal(body.version,state.version);state.archived=body.archived;state.version++;data={id,archive:archive()};receipts.set(body.requestId,data);if(state.lost){state.lost=false;return req.abort('failed');}}
  }else if(u.pathname.endsWith('/orders'))data={items:u.searchParams.get('locale')==='en'&&state.archived===(u.searchParams.get('archived')==='true')?[{id,archive:archive(),state:'paid',source:'web',customerName:'QA buyer',totalMinor:6628,channel:'web',createdAt:'2026-12-15T10:00:00Z',fulfillment}]:[]};
  else data={id,archive:archive(),state:'paid',source:'web',channel:'web',customer:{name:'QA buyer',email:'qa@example.invalid'},address:{name:'QA buyer',street:'QA street',city:'Naples',state:'FL',postalCode:'34109',country:'US'},lines:[],subtotalMinor:5400,shippingMinor:850,taxMinor:378,totalMinor:6628,createdAt:'2026-12-15T10:00:00Z',fulfillment,history:state.archived?[{action:'order.archived',actorId:'qa',createdAt:'2026-12-15T12:00:00Z',data:{actorName:'QA admin'}}]:[]};
  if(paginated&&u.pathname.endsWith('/orders')&&u.searchParams.get('locale')==='en'&&!u.searchParams.has('archived')){
   data.nextPage=u.searchParams.has('page')?null:1;
   if(u.searchParams.get('page')==='1')data.items=data.items.map(row=>({...row,id:'10000000-0000-4000-8000-000000000002'}));
  }
  await req.respond({status,contentType:'application/json',body:JSON.stringify({data})});
 });
 await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await click(page,locale==='es'?'Pedidos y ventas':'Orders and sales');await page.waitForSelector('[data-order-row]');return{page,state,commands};
}
test('Archive and restore orders from cards and detail; lost response retries same command ES/EN desktop/mobile',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const{page,state,commands}=await start(browser,locale,width),es=locale==='es';
  await click(page,es?'Activos':'Active');assert.ok(await page.$('[data-order-row]'),'Selected view remains loaded');
  await click(page,es?'Archivar':'Archive');await page.waitForFunction(()=>document.querySelector('[data-order-archive]')?.open);assert.equal(commands.length,0);
  await page.click('[data-order-archive] button[aria-label]');assert.equal(commands.length,0,'Dismiss never archives');
  await click(page,es?'Archivar':'Archive');await page.waitForFunction(()=>document.querySelector('[data-order-archive]')?.open);
  await page.click('[data-order-archive] button[type=submit]');await page.waitForSelector('[data-order-archive] [role=alert]');
  assert.ok(await page.$('[data-order-row]'),'Unknown result keeps card until confirmed');
  await page.click('[data-order-archive] button[aria-label]');await click(page,es?'Reintentar archivo':'Retry archive change');await page.waitForFunction(()=>document.querySelector('[data-order-archive]')?.open);
  await page.$eval('[data-order-archive] form',e=>{e.requestSubmit();e.requestSubmit();});await page.waitForFunction(()=>!document.querySelector('[data-order-archive]'));
  assert.equal(commands.length,2);assert.deepEqual(commands[0],commands[1]);assert.equal(state.version,1);assert.equal(await page.$('[data-order-row]'),null);
  await click(page,es?'Archivados':'Archived');await page.waitForSelector('[data-order-column=archived] [data-order-row]');
  assert.equal(await page.$eval('[data-order-row]',e=>e.draggable),false);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/order-archive-${locale}-${width}.png`),fullPage:true});
  await click(page,es?'Ver pedido':'View order');await page.waitForSelector('[data-sale-receipt]');assert.equal(await page.$('[data-order-fulfillment] form'),null);
  await click(page,es?'Restaurar pedido':'Restore order');await page.waitForFunction(()=>document.querySelector('[data-order-archive]')?.open);await page.click('[data-order-archive] button[type=submit]');await page.waitForFunction(()=>!document.querySelector('[data-order-archive]'));
  assert.equal(state.version,2);assert.equal(state.archived,false);assert.equal(commands[2].archived,false);assert.equal(await page.$('[data-order-row]'),null);
  await click(page,es?'Activos':'Active');await page.waitForSelector('[data-order-column=preparing] [data-order-row]');
  assert.equal(await page.$eval('[data-order-row] [data-payment]',e=>e.dataset.payment),'paid');await page.close();
 }}finally{await browser.close();}
});
test('Archive read-only view and conflicting versions fail without overwriting',{timeout:60000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const reader=await start(browser,'es',1440,{reader:true});assert.doesNotMatch(await reader.page.$eval('[data-order-board]',e=>e.textContent),/Archivar|Restaurar/);await click(reader.page,'Archivados');await reader.page.waitForSelector('[data-order-column=archived]');assert.equal(reader.commands.length,0);await reader.page.close();
  const{page,commands}=await start(browser,'es',1440,{conflict:true});await click(page,'Archivar');await page.waitForFunction(()=>document.querySelector('[data-order-archive]')?.open);await page.click('[data-order-archive] button[type=submit]');await page.waitForSelector('[data-order-archive] [role=alert]');assert.equal(await page.$('[data-order-archive] button[type=submit]'),null);assert.equal(commands.length,1);await page.click('[data-order-archive] button[aria-label]');await click(page,'Archivados');await page.waitForSelector('[data-order-row]');await page.close();
 }finally{await browser.close();}
});
test('Older orders load into the current view without replacing existing cards',{timeout:30000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const{page}=await start(browser,'es',390,{reader:true,paginated:true});assert.equal(await page.$$eval('[data-order-row]',es=>es.length),1);
  await click(page,'Cargar más pedidos');await page.waitForFunction(()=>document.querySelectorAll('[data-order-row]').length===2);assert.ok(await page.$(`[data-order-id="${id}"]`));
  assert.equal(await page.$$eval('button',es=>es.filter(e=>e.textContent.trim()==='Cargar más pedidos').length),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }finally{await browser.close();}
});
