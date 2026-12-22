const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Admin identity fields and domain errors stay clear across edit, save, duplicate and invalid input',{timeout:120000},async()=>{
 const b=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [390,1440]){
 const p=await b.newPage();let writes=0;await p.setViewport({width,height:1000});await p.setRequestInterception(true);p.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();const u=new URL(r.url());let data,status=200;
 if(u.pathname.endsWith('/session'))data={name:'Audit fixture',role:'administrator',capabilities:[{action:'categories.read',locales:['es','en']}]};else if(r.method()==='GET')data={definition:{fields:[{name:'code',type:'code',required:true,label:{es:'Codigo',en:'Code'}},{name:'name',type:'text',label:{es:'Nombre',en:'Name'}}]},items:[{id:'22222222-2222-4222-8222-222222222222',version:2,state:'published',values:{code:'original',name:'Original'}}],options:{},access:{canEdit:true,canPublish:false,fields:['*']},pagination:{page:1,total:1,pageSize:25}};else{writes++;status=409;}
 r.respond({status,contentType:'application/json',body:JSON.stringify(status===200?{data}:{error:{code:'CODE_ALREADY_EXISTS'}})});
 });await p.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await p.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Categories|Categor\u00edas/.test(e.textContent)).click());await p.waitForSelector('.workspace-table tbody button');await p.click('.workspace-table tbody button');assert.equal(await p.$eval('#manage-code',e=>e.disabled),true);
 await p.type('#manage-name',' updated');await p.click('.management-form button[type=submit]');await p.waitForSelector('[data-admin-alert=error]');assert.ok(await p.$eval('[data-admin-alert=error]',e=>/c\u00f3digo|code/.test(e.textContent)));assert.equal(await p.$eval('#manage-name',e=>e.value),'Original updated');assert.equal(writes,1);
 p.on('dialog',d=>d.accept());await p.click('.management-form-heading button');await p.waitForFunction(()=>!document.querySelector('#manage-code').disabled);await p.focus('#manage-code');await p.keyboard.down('Control');await p.keyboard.press('KeyA');await p.keyboard.up('Control');await p.type('#manage-code','invalid code');await p.click('#manage-name');assert.ok(await p.$('#manage-code-error'));await p.click('.management-form button[type=submit]');assert.equal(writes,1,'Invalid copied code never reaches the API');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.close();
 }}finally{await b.close();}
});

test('Saved attribute option codes stay fixed; copies remain editable; tracking has no misleading sales permission notice',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [390,1440]){
 const p=await browser.newPage();let writes=0;await p.setViewport({width,height:1000});await p.setRequestInterception(true);p.on('request',r=>{
 if(!r.url().includes('/api/staff/'))return r.continue();if(r.method()==='POST')writes++;const u=new URL(r.url());let data;
 if(u.pathname.endsWith('/session'))data={name:'Audit fixture',role:'administrator',capabilities:['catalog-attributes.read','order.read','order.transition'].map(action=>({action,locales:['es','en']}))};
 else if(u.pathname.includes('/sales/options'))data={customers:[],offers:[]};else if(u.pathname.includes('/sales/orders'))data={items:[]};
 else data={definition:{fields:[{name:'labelEs',type:'text',label:{es:'Nombre ES',en:'Spanish label'}},{name:'labelEn',type:'text',label:{es:'Nombre EN',en:'English label'}},{name:'code',type:'code',label:{es:'Codigo',en:'Code'}},{name:'dataType',type:'select',choices:['single_option'],label:{es:'Tipo',en:'Type'}},{name:'options',type:'attribute-options',label:{es:'Opciones',en:'Options'}}]},items:[{id:'22222222-2222-4222-8222-222222222222',version:2,state:'published',values:{code:'filling',dataType:'single_option',labelEs:'Relleno',labelEn:'Filling',options:[{code:'cheese',labelEs:'Queso',labelEn:'Cheese',active:true}]}}],options:{},access:{canEdit:true,fields:['*']},pagination:{page:1,total:1,pageSize:25}};
 r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});});
 await p.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
 await p.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Product attributes|Atributos de producto/.test(e.textContent)).click());await p.waitForSelector('.workspace-table tbody button');await p.click('.workspace-table tbody button');
 assert.equal(await p.$eval('.attribute-option-row input',e=>e.disabled),true);assert.equal(await p.$eval('.attribute-option-row label:nth-of-type(2) input',e=>e.disabled),false);
 if(width===1440)assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('#manage-code').getBoundingClientRect().top-document.querySelector('#manage-dataType').getBoundingClientRect().top)<3),'Identity hints never displace adjacent controls');
 await p.click('.attribute-option-row button');await p.waitForFunction(()=>document.querySelectorAll('.attribute-option-row').length===2);assert.equal(await p.$eval('.attribute-option-row:nth-of-type(2) input',e=>e.disabled),false);
 p.on('dialog',d=>d.accept());await p.$eval('.management-form-heading button',e=>e.click());await p.waitForFunction(()=>!document.querySelector('.attribute-option-row input').disabled);
 const changeOption=async value=>p.$eval('.attribute-option-row input',(e,value)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));},value);
 await changeOption('QUESO');await p.waitForFunction(()=>document.querySelector('.attribute-option-row [role=alert]'));
 assert.match(await p.$eval('.attribute-option-row [role=alert]',e=>e.textContent),locale==='es'?/no admite may\u00fasculas/:/cannot contain uppercase/);
 await p.$eval('.management-form',e=>e.requestSubmit());assert.equal(writes,0,'Invalid uppercase option code must not reach API');
 assert.match(await p.$eval('.attribute-option-row input',e=>e.validationMessage),locale==='es'?/min\u00fasculas/:/lowercase/);
 await changeOption('queso');await p.waitForFunction(()=>!document.querySelector('.attribute-option-row [role=alert]'));assert.equal(await p.$eval('.attribute-option-row input',e=>e.validity.valid),true);
 assert.equal(await p.$eval('.attribute-option-row label:nth-of-type(2) input',e=>e.validity.valid),true,'Display labels may contain uppercase letters');

 await p.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Shipment tracking|Seguimiento de env/.test(e.textContent)).click());await p.waitForSelector('[data-sales-editor]');await p.waitForFunction(()=>!document.querySelector('[data-sales-editor]').textContent.match(/Loading customers|Cargando clientes/));
 assert.ok(await p.$eval('[data-sales-editor]',e=>!/New test sale|Nueva venta de prueba|additional permission|permiso adicional/.test(e.textContent)));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.close();
 }}finally{await browser.close();}
});
