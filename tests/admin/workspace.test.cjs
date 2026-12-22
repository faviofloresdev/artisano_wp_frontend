const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const dashboardFixture={generatedAt:'2026-12-21T16:00:00Z',period:{days:30,start:'2026-11-22',end:'2026-12-21',timeZone:'America/New_York'},orders:null,finances:null,customers:null};
test('Navigation follows category-to-inventory creation order in both languages and mobile',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data:new URL(r.url()).pathname.endsWith('/dashboard')?dashboardFixture:{name:'Navigation review',role:'administrator',capabilities:['categories','catalog-attributes','attributes','products','variants','inventory','shipping','taxes','plans','retailers','customers','subscriptions','finances','media','newsletter','order','content'].map(id=>({action:id+'.read',locales:['es','en']}))}})});});
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await page.waitForSelector('.workspace-home');
  const labels=await page.$$eval('.workspace-sidebar nav button',els=>els.map(e=>e.textContent.trim()));
  assert.deepEqual(labels.slice(0,7),locale==='es'?['Inicio','Categorías','Atributos de productos','Características y filtros','Productos','Presentaciones y precios','Inventario']:['Overview','Categories','Product attributes','Features and filters','Products','Variants and prices','Inventory']);
  const before=(a,b)=>assert.ok(labels.indexOf(a)<labels.indexOf(b),a+' before '+b);
  if(locale==='es'){before('Tiendas y cadenas','Locales donde comprar');before('Clientes','Pedidos y ventas');before('Planes recurrentes','Suscripciones');}
  else{before('Retailers','Retail locations');before('Customers','Orders and sales');before('Recurring plans','Subscriptions');}
  if(width===390)await page.click('.workspace-menu-toggle');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/admin-menu-creation-${locale}-${width}.png`),fullPage:true});await page.close();
 }}finally{await browser.close();}
});
test('SaaS workspace navigation, role visibility, category states and sign out work in ES/EN across desktop/mobile',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const out=path.resolve(__dirname,'../../../../tmp/admin-workspace');await fs.mkdir(out,{recursive:true});
 try{
  for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
   const page=await browser.newPage(),errors=[];let signedOut=false,writes=0;
   page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000});
   await page.setRequestInterception(true);page.on('request',r=>{
    if(!r.url().includes('/api/staff/'))return r.continue();
    const url=new URL(r.url());if(r.method()==='POST'){writes++;signedOut=true;}
    const data=url.pathname.endsWith('/dashboard')?dashboardFixture:url.pathname.endsWith('/session')?{name:'Favio Flores',role:'administrator',capabilities:['category.read','content.read','order.read'].map(action=>({action,locales:['es','en']}))}:url.pathname.endsWith('/categories')?{items:[{id:'1',code:'arepas',active:true},{id:'2',code:'empanadas',active:false}]}:url.pathname.endsWith('/orders')?{items:[]}:url.pathname.endsWith('/options')?{customers:[],offers:[]}:url.pathname.endsWith('/content')?{definitions:[],items:[]}:url.pathname.endsWith('/email-templates')?{definitions:[],items:[]}:{};
    return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
   });
   await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
   await page.waitForSelector('.workspace-home');assert.equal(await page.$eval('h1',e=>e.textContent),locale==='es'?'Inicio':'Overview');
   await page.waitForSelector('[data-metric]');assert.equal(await page.$$eval('[data-metric]',es=>es.length),4);assert.equal(await page.$$eval('.workspace-sidebar nav button',es=>es.length),8);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok(await page.$$eval('[data-metric]',es=>es.every(e=>e.getBoundingClientRect().right<=innerWidth&&e.scrollWidth<=e.clientWidth)));
   if(locale==='es'&&[390,1440].includes(width))await page.screenshot({path:path.join(out,`home-${width}.png`),fullPage:true});
   const nav=async name=>{const toggle=await page.$('.workspace-menu-toggle');if(toggle&&await toggle.evaluate(e=>e.checkVisibility()&&e.getAttribute('aria-expanded')==='false'))await toggle.click();const buttons=await page.$$('.workspace-sidebar nav button');for(const b of buttons)if(await b.evaluate((e,n)=>e.textContent===n,name)){await b.click();break;}};
   await nav(locale==='es'?'Categorías':'Categories');await page.waitForSelector('.workspace-table');assert.equal(await page.$$eval('.workspace-table tbody tr',es=>es.length),2);
   assert.match(await page.$eval('.workspace-table',e=>e.textContent),locale==='es'?/Inactiva/:/Inactive/);
   assert.ok(!(await page.$eval('main',e=>e.textContent)).includes('Versión 1'));
   if(locale==='es'&&width===1440)await page.screenshot({path:path.join(out,'categories-desktop.png'),fullPage:true});
   for(const [label,selector] of [[locale==='es'?'Pedidos y ventas':'Orders and sales','h1'],[locale==='es'?'Contenido de la web':'Website content','h1'],[locale==='es'?'Correos':'Emails','h1']]){await nav(label);await page.waitForFunction(t=>document.querySelector('h1').textContent===t,{},label);}
   assert.equal(writes,0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.click('.admin-header button');await page.waitForSelector('#staff-email');assert.equal(signedOut,true);assert.equal(await page.$('.workspace-sidebar'),null);assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
});

test('Read-only staff see only granted modules and denied locale does not retain categories',async()=>{
 const b=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const p=await b.newPage();await p.setRequestInterception(true);p.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();const u=new URL(r.url()),isSession=u.pathname.endsWith('/session'),denied=u.searchParams.get('locale')==='en';return r.respond({status:denied?403:200,contentType:'application/json',body:JSON.stringify(denied?{error:{code:'FORBIDDEN'}}:{data:u.pathname.endsWith('/dashboard')?dashboardFixture:isSession?{name:'Read Only',role:'viewer',capabilities:[{action:'category.read',locales:['es']}]}:{items:[{id:'1',code:'arepas',active:true}]}})});});await p.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await p.waitForSelector('[data-metric]');assert.equal(await p.$$eval('.workspace-sidebar nav button',es=>es.length),2);await p.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>e.textContent.trim()==='Categor\u00edas').click());await p.waitForSelector('.workspace-table');await p.select('#admin-interface-language','en');await p.waitForFunction(()=>!document.querySelector('.workspace-table'));assert.match(await p.$eval('.admin-category-list',e=>e.textContent),/not enabled/);}finally{await b.close();}
});

test('Switching modules protects unsaved content when cancelled and discards it only after confirmation',async()=>{
 const b=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const p=await b.newPage();let writes=0;await p.setRequestInterception(true);
  p.on('request',r=>{
   if(!r.url().includes('/api/staff/'))return r.continue();if(r.method()==='POST')writes++;
   const data=new URL(r.url()).pathname.endsWith('/dashboard')?dashboardFixture:new URL(r.url()).pathname.endsWith('/session')?{name:'Content Editor',role:'editor',capabilities:[{action:'content.read',locales:['es']},{action:'content.edit',locales:['es']}]}:{definitions:[{key:'header',label:{es:'Cabecera',en:'Header'},fields:[{name:'title',label:{es:'Título',en:'Title'},type:'text',maxLength:100}]}],items:[{key:'header',revision:1,values:{title:'Título guardado'},access:{canEdit:true,canPublish:false,editableFields:['title']}}]};
   return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await p.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await p.waitForSelector('[data-dashboard]');await p.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar button')].find(e=>e.textContent==='Contenido de la web').click());await p.waitForSelector('#cms-title');await p.type('#cms-title',' editado');
  p.once('dialog',d=>d.dismiss());await p.click('.workspace-sidebar nav button');assert.ok(await p.$('#cms-title'));assert.match(await p.$eval('#cms-title',e=>e.value),/editado/);
  p.once('dialog',d=>d.accept());await p.click('.workspace-sidebar nav button');await p.waitForSelector('.workspace-home');assert.equal(await p.$('#cms-title'),null);assert.equal(writes,0);
 }finally{await b.close();}
});
