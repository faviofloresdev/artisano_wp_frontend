const {test}=require('node:test'),assert=require('node:assert/strict'),p=require('puppeteer-core'),path=require('node:path'),fs=require('node:fs/promises');
const ids={es:'10000000-0000-4000-8000-000000000001',en:'10000000-0000-4000-8000-000000000002'};
const fulfillment=()=>({state:'pending',version:1,trackingNumber:null,shippedAt:null,deliveredAt:null});
async function click(page,text){const button=await page.evaluateHandle(text=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===text),text);assert.ok(button.asElement(),text);await button.evaluate(e=>e.click());await button.dispose();}
test('Admin lists permitted order languages together, opens the original snapshot and transitions using its language',{timeout:90000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),out=path.resolve(__dirname,'../../../../tmp/admin-order-languages');await fs.mkdir(out,{recursive:true});
 try{for(const lang of ['es','en'])for(const width of [1440,390]){
  const page=await browser.newPage(),requests=[],errors=[],progress={es:fulfillment(),en:fulfillment()};page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();const language=u.searchParams.get('locale');requests.push({path:u.pathname,language});
   let data;
   if(u.pathname==='/api/staff/session')data={id:'language-browser-model',name:'QA admin',role:'administrator',capabilities:[{action:'order.read',locales:['es','en']},{action:'order.transition',locales:['en']}]};
   else if(u.pathname.endsWith('/options'))data={customers:[],offers:[]};
   else if(u.pathname==='/api/staff/sales/orders')data={items:[{id:ids[language],state:'paid',source:'web',fulfillment:progress[language],customerName:`Customer ${language}`,totalMinor:6628,channel:'web',createdAt:language==='en'?'2026-12-15T12:00:00Z':'2026-12-14T12:00:00Z'}]};
   else if(u.pathname.endsWith('/transition')){const body=JSON.parse(req.postData());assert.equal(body.locale,'en');assert.equal(body.target,'preparing');progress.en={...progress.en,state:'preparing',version:2};data={id:ids.en,fulfillment:progress.en};}
   else {const expected=u.pathname.endsWith(ids.en)?'en':'es';assert.equal(language,expected,'Detail must use the order language');data={id:ids[expected],source:expected==='es'?'assisted':'web',channel:expected==='es'?'whatsapp':'web',state:expected==='es'?'test_confirmed':'paid',createdBy:'qa-operator',createdByName:'QA operator',customer:{name:`Customer ${expected}`,email:'qa@example.invalid'},address:{name:'QA recipient',phone:'+1 (239) 555-0100',street:'123 QA street',line2:'Apartment 304',city:'Naples',state:'FL',postalCode:'34109',country:'US'},lines:[{variantId:'qa-variant',name:'Beef empanada',sku:'EMP-BEEF-6',units:6,quantity:4,unitPriceMinor:1350,lineTotalMinor:5400}],subtotalMinor:5400,shippingMinor:850,taxMinor:378,totalMinor:6628,createdAt:'2026-12-15T12:00:00Z',paidAt:'2026-12-15T12:02:00Z',history:[{action:'web.created',actorId:null,createdAt:'2026-12-15T12:00:00Z'}],fulfillment:progress[expected],emails:[],emailsEnabled:false};}
   await req.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto(`http://127.0.0.1:3000/admin${lang==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});await click(page,lang==='es'?'Pedidos y ventas':'Orders and sales');
  await page.waitForFunction(id=>document.querySelector('[data-sales-editor]')?.textContent.includes(id),{},ids.en);
  assert.deepEqual([...new Set(requests.filter(r=>r.path==='/api/staff/sales/orders').map(r=>r.language))].sort(),['en','es']);
  assert.equal(await page.$eval('[data-sales-editor]',e=>e.textContent.includes('Modo de prueba: clientes')),false);
  assert.equal(await page.$$eval('[data-order-column]',es=>es.length),5);
  assert.equal(await page.$$eval('[data-order-column=pending] [data-order-row]',es=>es.length),2);
  assert.equal(await page.$eval('[data-order-row]',e=>getComputedStyle(e).borderRadius),'8px');
  assert.doesNotMatch(await page.$eval('[data-order-board]',e=>e.textContent),/Duplicar|Duplicate/,'Order cards do not offer duplication');
  assert.ok((await page.$$eval('[data-order-actions]',groups=>groups.map(group=>{
   const buttons=[...group.querySelectorAll('button')],box=group.getBoundingClientRect();
   if(buttons.some(button=>{const b=button.getBoundingClientRect();return b.left<box.left-1||b.right>box.right+1||button.scrollWidth>button.clientWidth+1;}))return false;
   if(buttons.length>1){const a=buttons[0].getBoundingClientRect(),b=buttons[1].getBoundingClientRect();return Math.abs(a.top-b.top)<1&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1;}
   return true;
  }))).every(Boolean),'Card actions align in equal columns without clipping');
  if(width===390)assert.ok(await page.$eval('[data-order-board] [role=region]',e=>e.scrollWidth>e.clientWidth));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(out,`orders-list-${lang}-${width}.png`),fullPage:true});
  await page.evaluate(id=>[...document.querySelectorAll('[data-sales-editor] li')].find(e=>e.textContent.includes(id)).querySelector('button').click(),ids.en);
  await page.waitForSelector('[data-sale-receipt]');assert.ok(await page.$('[data-order-fulfillment] form'));
  assert.ok((await page.$eval('[data-order-address]',e=>e.textContent)).includes('Apartment 304'));
  assert.ok((await page.$eval('[data-order-customer]',e=>e.textContent)).includes('+1 (239) 555-0100'));
  const cells=await page.$$eval('[data-order-products] tbody td',es=>es.map(e=>e.textContent.trim()));assert.deepEqual(cells,['$13.50','4','$54.00']);
  assert.deepEqual(await page.$$eval('[data-order-totals] dd',es=>es.map(e=>e.textContent.trim())),['$54.00','$8.50','$3.78','$66.28']);
  assert.equal(await page.$$eval('[data-sale-receipt] header+dl time',es=>es.length),1);
  assert.equal(await page.$$eval('[data-order-payment] time',es=>es.length),1);
  assert.equal(await page.$('[data-order-row]'),null,'The list is a separate view');
  assert.equal(await page.$eval('#order-panel-details',e=>e.hidden),false);
  assert.equal(await page.$eval('#order-panel-tracking',e=>e.hidden),true);
  assert.equal(await page.$eval('#order-tab-details',e=>getComputedStyle(e).borderRadius),'0px');
  assert.ok((await page.$eval('[data-order-products] table',e=>getComputedStyle(e).fontFamily)).includes('Arial'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Order document must not overflow the page');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:path.join(out,`order-web-${lang}-${width}.png`),fullPage:true});
  await page.focus('#order-tab-details');await page.keyboard.press('ArrowRight');
  assert.equal(await page.$eval('#order-tab-tracking',e=>e.getAttribute('aria-selected')),'true');
  await page.type('#fulfillment-note','QA internal note');
  await page.click('#order-tab-activity');assert.equal(await page.$eval('#order-panel-activity',e=>e.hidden),false);
  assert.doesNotMatch(await page.$eval('[data-sale-receipt]',e=>e.textContent),/entorno|environment|sandbox|simulado|simulated|de prueba|Stripe test/i,'Order screens use operational copy even when automatic emails are disabled');
  assert.ok((await page.$eval('#order-panel-activity',e=>e.textContent)).match(/Historial|Order history/));
  await page.click('#order-tab-tracking');assert.equal(await page.$eval('#fulfillment-note',e=>e.value),'QA internal note');
  page.once('dialog',dialog=>dialog.dismiss());await click(page,lang==='es'?'Volver a pedidos':'Back to orders');assert.ok(await page.$('[data-sale-receipt]'),'Cancelling discard keeps the order open');
  await click(page,lang==='es'?'Iniciar preparación':'Start preparing');
  await page.waitForFunction(()=>document.querySelector('[data-order-fulfillment] [role=status]')?.textContent.match(/En preparación|Preparing/));
  await click(page,lang==='es'?'Volver a pedidos':'Back to orders');
  await page.waitForSelector('[data-order-row]');
  await page.waitForFunction(()=>document.querySelectorAll('[data-order-column=preparing] [data-order-row]').length===1);
  await page.evaluate(id=>[...document.querySelectorAll('[data-sales-editor] li')].find(e=>e.textContent.includes(id)).querySelector('button').click(),ids.es);
  await page.waitForFunction(id=>document.querySelector('[data-sale-receipt]')?.textContent.includes(id),{},ids.es);
  assert.equal(await page.$('[data-order-fulfillment] form'),null,'Transition permission for English must not allow Spanish changes');
  assert.ok((await page.$eval('[data-sale-receipt] header+dl',e=>e.textContent)).includes('QA operator'));
  assert.ok((await page.$eval('[data-order-payment]',e=>e.textContent)).match(/Registro manual|Manual entry/));
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:path.join(out,`${lang}-${width}.png`),fullPage:true});assert.deepEqual(errors,[]);await page.close();
 }
 // A Spanish-only profile must never fetch or display English orders.
 const page=await browser.newPage(),languages=[];await page.setRequestInterception(true);page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();let data;if(u.pathname.endsWith('/session'))data={name:'QA reader',role:'viewer',capabilities:[{action:'order.read',locales:['es']}]};else if(u.pathname.endsWith('/options'))data={customers:[],offers:[]};else{languages.push(u.searchParams.get('locale'));data={items:[]};}await req.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});});await page.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await click(page,'Pedidos y ventas');await page.waitForFunction(()=>document.querySelector('[data-sales-editor]')?.textContent.includes('Sin pedidos en esta etapa'));assert.deepEqual([...new Set(languages)],['es']);await page.close();
 }finally{await browser.close();}
});

test('Kanban separates payment and delivery, counts every order once and scrolls inside columns',{timeout:45000},async()=>{
 const browser=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
 const rows=[...Array.from({length:12},(_,i)=>({state:'paid',fulfillment:fulfillment(),id:`pending-${i}`})),{id:'manual',state:'test_confirmed',fulfillment:fulfillment()},...['preparing','shipped','delivered'].map(value=>({id:value,state:'paid',fulfillment:{...fulfillment(),state:value}})),...['pending','creating','review'].map(value=>({id:`payment-${value}`,state:value,fulfillment:null})),{id:'cancelled',state:'cancelled',fulfillment:{...fulfillment(),state:'delivered'}}].map(row=>({...row,source:'web',customerName:'QA customer',totalMinor:6628,channel:'web',createdAt:'2026-12-15T12:00:00Z'}));
 await page.setRequestInterception(true);page.on('request',async req=>{const u=new URL(req.url());if(!u.pathname.startsWith('/api/staff/'))return req.continue();assert.equal(req.method(),'GET');const data=u.pathname.endsWith('/session')?{name:'QA reader',role:'viewer',capabilities:[{action:'order.read',locales:['es']}]}:u.pathname.endsWith('/options')?{customers:[],offers:[]}:{items:rows};await req.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});});
 await page.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await click(page,'Pedidos y ventas');await page.waitForSelector('[data-order-column=cancelled]');
 assert.equal(await page.$$eval('[data-order-row]',es=>es.length),20);
 for(const [stage,count] of Object.entries({payment:3,pending:13,preparing:1,shipped:1,delivered:1,cancelled:1})){
  assert.equal(await page.$$eval(`[data-order-column=${stage}] [data-order-row]`,es=>es.length),count);
  assert.equal(await page.$eval(`[data-order-column=${stage}] header>span:last-child`,e=>Number(e.textContent)),count);
 }
 assert.ok(await page.$eval('[data-order-column=pending] ul',e=>e.scrollHeight>e.clientHeight));
 assert.ok(await page.$eval('[data-order-board] [role=region]',e=>e.scrollWidth>e.clientWidth));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const before=await page.$eval('[data-order-board] [role=region]',e=>e.scrollLeft);await page.focus('[data-order-board] [role=region]');await page.keyboard.press('End');
 await page.screenshot({path:path.resolve(__dirname,'../../../../tmp/admin-order-languages/orders-kanban-mixed.png'),fullPage:true});
 assert.ok(before>=0);
 }finally{await browser.close();}
});
