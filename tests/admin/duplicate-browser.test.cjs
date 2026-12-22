const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const names={products:['Productos','Products'],categories:['Categorías','Categories'],'catalog-attributes':['Atributos de productos','Product attributes'],attributes:['Características y filtros','Features and filters'],variants:['Presentaciones y precios','Variants and prices'],inventory:['Inventario','Inventory'],customers:['Clientes','Customers'],shipping:['Configuración de envíos','Shipping settings'],taxes:['Impuestos','Taxes'],plans:['Planes recurrentes','Recurring plans'],subscriptions:['Suscripciones','Subscriptions'],newsletter:['Newsletter','Newsletter'],finances:['Ingresos y gastos','Income and expenses'],retailers:['Tiendas y cadenas','Retailers']};
const sourceId='22222222-2222-4222-8222-222222222222';
const field=(name,type='text',extra={})=>({name,type,label:{es:name,en:name},...extra});
test('All management modules duplicate into unsaved forms; alerts, idempotent retry, no auto-publication, inventory and reader permissions', {timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});const out=path.resolve(__dirname,'../../../../tmp/admin-duplicate');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en']){
 const page=await browser.newPage(),writes=[],errors=[];let canEdit=true,failNext=false;page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.setViewport({width:1440,height:1000});
 const rowFor=resource=>({id:sourceId,version:5,state:'published',values:resource==='inventory'?{variantId:'same-variant',delta:10,reason:'Previous adjustment'}:resource==='variants'?{sku:'EXAMPLE-6',name:'Example'}:{name:'Example',code:'example',slug:'example',email:'source@example.invalid',status:'active',consentReference:'original-consent',nextDate:'2027-01-01',date:'2026-12-11',reference:'receipt-1',...(resource==='catalog-attributes'?{dataType:'single_option',options:[{id:'original-option',code:'small',labelEs:'Pequeño',labelEn:'Small',active:true}]}:{})}});
 const fieldsFor=resource=>Object.keys(rowFor(resource).values).map(name=>field(name,name==='options'?'attribute-options':['date','nextDate'].includes(name)?'date':name==='email'?'email':name==='delta'?'number':name==='reason'?'textarea':'text',{required:name==='email',min:name==='delta'?-1000:undefined}));
 await page.setRequestInterception(true);page.on('request',r=>{
  if(!r.url().includes('/api/staff/'))return r.continue();const u=new URL(r.url());let body={},status=200;
  if(u.pathname.endsWith('/session'))body={data:{name:'Synthetic editor',role:canEdit?'administrator':'viewer',capabilities:Object.keys(names).map(resource=>({action:resource+'.read',locales:['es','en']}))}};
  else if(u.pathname.startsWith('/api/staff/manage/')){const parts=u.pathname.split('/'),resource=parts[4];
   if(r.method()==='GET')body={data:{definition:{label:{es:names[resource][0],en:names[resource][1]},fields:fieldsFor(resource),publish:true},items:[rowFor(resource)],options:{},access:{canEdit,canPublish:canEdit,canArchive:canEdit,fields:['*']},pagination:{page:1,total:1,pageSize:25}}};
   else{const sent=JSON.parse(r.postData());writes.push({resource,id:parts[5],...sent});if(failNext){failNext=false;status=503;body={error:{code:'SYNTHETIC_UNAVAILABLE'}};}else body={data:{id:parts[5],version:sent.version+1,state:'draft',values:sent.values}};}
  }else{status=501;body={error:{code:'UNEXPECTED_SYNTHETIC_CALL'}};}
  return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
 const open=async resource=>{await page.evaluate(label=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(b=>b.querySelector('span')?.textContent===label).click(),names[resource][locale==='es'?0:1]);await page.waitForSelector(`[data-management-resource="${resource}"] .workspace-table tbody tr button`);};
 for(const resource of Object.keys(names)){
  await open(resource);assert.ok(await page.evaluate(()=>{const h=document.querySelector('th[data-column=actions]'),buttons=[...document.querySelectorAll('tbody tr:first-child td[data-column=actions] button')],last=buttons.at(-1);return getComputedStyle(h).textAlign==='right'&&Math.abs(h.getBoundingClientRect().right-parseFloat(getComputedStyle(h).paddingRight)-last.getBoundingClientRect().right)<2&&buttons.every(b=>Math.abs(b.getBoundingClientRect().top-last.getBoundingClientRect().top)<2);}), 'Action heading and all row buttons align consistently');assert.equal(!!await page.$('#management-language'),!['attributes','catalog-attributes'].includes(resource),'Only bilingual records omit the content-language selector');const before=writes.length;
  if(resource==='categories'){const targetLocale=locale==='es'?'en':'es',loaded=page.waitForResponse(r=>r.url().includes('/api/staff/manage/categories?locale='+targetLocale));await page.select('#management-language',targetLocale);await loaded;}
  await page.click('.workspace-table tbody tr:first-child button+button');await page.waitForSelector('.management-form');assert.equal(writes.length,before,'Copy must not perform a mutation');
  await page.waitForSelector('[data-admin-alert=info]');
  if(resource==='inventory'){assert.equal(await page.$eval('#manage-delta',e=>e.value),'0');assert.equal(await page.$eval('#manage-reason',e=>e.value),'');continue;}
  if(resource==='catalog-attributes'){await page.click('.attribute-option-row button');assert.equal(await page.$$eval('.attribute-option-row',es=>es.length),2);}
  if(resource==='variants')assert.match(await page.$eval('#manage-sku',e=>e.value),/-COPY-[A-F0-9]{8}$/);else assert.match(await page.$eval('#manage-code',e=>e.value),/-copy-[a-f0-9]{8}$/);
  if(['customers','newsletter'].includes(resource))assert.equal(await page.$eval('#manage-email',e=>e.value),'');
  if(['subscriptions','newsletter'].includes(resource))assert.equal(await page.$eval('#manage-status',e=>e.value),'pending');
  await page.$eval('#manage-email',e=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'copy@example.invalid');e.dispatchEvent(new Event('input',{bubbles:true}));}).catch(()=>{});
  if(resource==='products')failNext=true;
  await page.click('.management-form button[type=submit]');
  if(resource==='products'){await page.waitForSelector('[data-admin-alert=error]');assert.ok(await page.$('.management-form'));await page.click('.management-form button[type=submit]');assert.equal(writes.at(-2).requestId,writes.at(-1).requestId);}
  await page.waitForSelector('[data-admin-alert=success]');const saved=writes.at(-1);assert.notEqual(saved.id,sourceId);assert.equal(saved.version,0);assert.equal(saved.operation,'save');assert.equal(saved.locale,resource==='categories'?(locale==='es'?'en':'es'):locale,'Copies save only to the selected content language');if(resource!=='variants')assert.equal(rowFor(resource).values.email,'source@example.invalid');
  if(resource==='catalog-attributes'){assert.equal(saved.values.options.length,2);assert.ok(saved.values.options.every(o=>o.id===undefined));assert.notEqual(saved.values.options[0].code,saved.values.options[1].code);}
  const scroll=await page.evaluate(()=>scrollY);await page.click('[data-admin-alert] button');assert.equal(await page.evaluate(()=>scrollY),scroll);
  if(resource==='categories')await page.screenshot({path:path.join(out,`${locale}-1440.png`),fullPage:true});
 }
 // Reader can inspect the same records but cannot prepare copies.
 canEdit=false;await page.reload({waitUntil:'networkidle0'});await open('categories');assert.equal(await page.$$eval('.workspace-table tbody button',es=>es.length),1);await page.click('.workspace-table tbody button');assert.equal(await page.$$eval('.management-form-heading button',es=>es.some(e=>/Duplicar|Duplicate/.test(e.textContent))),false);
 canEdit=true;await page.reload({waitUntil:'networkidle0'});await page.setViewport({width:390,height:950});await open('products');const beforeMobile=writes.length;await page.click('.workspace-table tbody tr button+button');await page.waitForSelector('.management-form');assert.equal(writes.length,beforeMobile);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(out,`${locale}-390.png`),fullPage:true});
 assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await browser.close();}
});
