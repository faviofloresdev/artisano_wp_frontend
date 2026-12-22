const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),puppeteer=require('puppeteer-core');
const id='11111111-1111-4111-8111-111111111111',base='http://127.0.0.1:3000';
const modules=[['categories','Categorías','Categories'],['catalog-attributes','Atributos de productos','Product attributes'],['attributes','Características y filtros','Features and filters'],['products','Productos','Products'],['variants','Presentaciones y precios','Variants and prices'],['inventory','Inventario','Inventory'],['customers','Clientes','Customers'],['shipping','Configuración de envíos','Shipping settings'],['taxes','Impuestos','Taxes'],['plans','Planes recurrentes','Recurring plans'],['subscriptions','Suscripciones','Subscriptions'],['newsletter','Newsletter','Newsletter'],['finances','Ingresos y gastos','Income and expenses'],['retailers','Tiendas y cadenas','Retailers'],['media','Imágenes','Images'],['content','Contenido de la web','Website content'],['stores','Locales donde comprar','Retail locations'],['emails','Correos','Emails'],['sales','Pedidos y ventas','Orders and sales'],['shipments','Seguimiento de envíos','Shipment tracking']];
test('Refresh actions are compact, accessible and positioned beside controls across admin ES/EN desktop/mobile',{timeout:240000},async()=>{
 const out=path.resolve(__dirname,'../../../../tmp/admin-refresh');fs.mkdirSync(out,{recursive:true});const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});let current;const errors=[];
 try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const p=current=await b.newPage();await p.setViewport({width,height:1000});p.on('pageerror',e=>errors.push(e.message));let reads=0,writes=0;
  const capabilities=[...modules.map(([key])=>key+'.read'),'content.read','order.read','order.create_assisted','order.transition','finances.edit'].map(action=>({action,locales:['es','en']}));
  const order={id,orderLocale:'es',source:'assisted',state:'test_confirmed',channel:'admin',customerName:'Browser fixture',customer:{name:'Browser fixture',email:'fixture@example.invalid'},address:{name:'Browser fixture',email:'fixture@example.invalid',street:'123 Example Street',city:'Miami',state:'FL',postalCode:'33101',country:'US'},lines:[],totalMinor:1200,subtotalMinor:1200,taxMinor:0,shippingMinor:0,createdAt:new Date().toISOString(),createdBy:'fixture',history:[],payment:null,fulfillment:{state:'pending',version:1,trackingNumber:null,shippedAt:null,deliveredAt:null}};
  await p.setRequestInterception(true);p.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();reads++;if(r.method()!=='GET')writes++;const u=new URL(r.url());let data;
   if(u.pathname.endsWith('/session'))data={name:'Refresh fixture',role:'administrator',capabilities};
   else if(u.pathname.includes('/sales/options'))data={customers:[],offers:[]};
   else if(u.pathname.endsWith('/sales/orders/'+id))data=order;
   else if(u.pathname.endsWith('/sales/orders'))data={items:u.searchParams.get('locale')==='es'?[order]:[]};
   else if(u.pathname.endsWith('/content'))data={definitions:['header','stores'].map(key=>({key,label:{es:key,en:key},fields:[{name:'title',type:'text',maxLength:200,label:{es:'Título',en:'Title'}}],...(key==='stores'?{items:[]}:{} )})),items:['header','stores'].map(key=>({key,revision:1,values:{title:'Original',items:[]},access:{canEdit:true,canPublish:false,editableFields:['title','items']}}))};
   else if(u.pathname.endsWith('/email-templates'))data={definitions:[{key:'contact-internal',label:{es:'Contacto',en:'Contact'},audience:'internal',connected:true,tokens:[]}],items:[{key:'contact-internal',revision:1,values:{subject:'Original',body:'Message'},access:{canEdit:true,canPublish:false,editableFields:['subject','body']}}],samples:{}};
   else data={definition:{fields:[],help:{es:'',en:''}},items:[],options:{},access:{canEdit:true,canPublish:false,fields:['*']},pagination:{page:1,total:0,pageSize:25}};
   return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await p.goto(base+'/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  for(const[key,es,en]of modules){await p.evaluate(label=>[...document.querySelectorAll('#workspace-navigation button')].find(b=>b.textContent.trim()===label).click(),locale==='es'?es:en);
   await p.waitForSelector(key==='sales'||key==='shipments'?'[data-sales-editor]':key==='content'||key==='stores'?'.cms-editor':key==='emails'?'[data-email-editor]':key==='media'?'.management-media':`[data-management-resource="${key}"]`);
   await p.waitForFunction(()=>[...document.querySelectorAll('[data-admin-refresh]')].some(b=>!b.disabled));
   const controls=await p.$$eval('[data-admin-refresh]',es=>es.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return{w:r.width,h:r.height,text:e.textContent.trim(),label:e.getAttribute('aria-label'),title:e.title,type:e.type,svg:!!e.querySelector('svg')}}));
   assert.equal(controls.length,1,key);for(const c of controls){assert.ok(c.w<=42&&c.h<=42,key+':compact');assert.equal(c.text,'',key);assert.equal(c.type,'button');assert.ok(c.label&&c.label===c.title&&c.svg,key+':accessible');}
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key+':overflow');
   const before=reads;await p.$eval('[data-admin-refresh]',e=>e.click());await p.waitForFunction(()=>!document.querySelector('[data-admin-refresh]')?.disabled);assert.ok(reads>before,key+':reload');
   if(['shipping','content','emails','sales'].includes(key))await p.screenshot({path:path.join(out,`${key}-${locale}-${width}.png`),fullPage:true});
   if(key==='content'){
    await p.type('#cms-title',' changed');const originalReads=reads;p.once('dialog',d=>d.dismiss());await p.$eval('[data-admin-refresh]',e=>e.click());assert.equal(await p.$eval('#cms-title',e=>e.value),'Original changed');assert.equal(reads,originalReads,'Cancelling reload preserves unsaved content');
    p.once('dialog',d=>d.accept());await p.$eval('[data-admin-refresh]',e=>e.click());await p.waitForFunction(()=>document.querySelector('#cms-title')?.value==='Original');
   }
   if(key==='sales'){
    await p.waitForSelector('[data-order-id]');await p.$eval('[data-order-id] button',e=>e.click());await p.waitForSelector('[data-manual-payment] [data-admin-refresh]');await p.$eval('[data-manual-payment] [data-admin-refresh]',e=>e.click());
    await p.click('#order-tab-tracking');await p.waitForSelector('[data-order-fulfillment] [data-admin-refresh]');assert.equal(await p.$('[data-order-fulfillment]>[data-admin-refresh]'),null,'Refresh belongs in the heading');await p.$eval('[data-order-fulfillment] [data-admin-refresh]',e=>e.click());
   }
  }
  assert.equal(writes,0,'Refresh actions must not save data');await p.close();
 }assert.deepEqual(errors,[]);}catch(e){if(current&&!current.isClosed()){await current.screenshot({path:path.join(out,'failure.png'),fullPage:true});fs.writeFileSync(path.join(out,'failure.txt'),await current.evaluate(()=>document.body.innerText));}throw e;}finally{await b.close();}
});
