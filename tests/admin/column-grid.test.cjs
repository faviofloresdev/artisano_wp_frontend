const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),path=require('node:path'),fs=require('node:fs/promises');
test('Column preferences: per-user/module persistence, permissions, reset, keyboard, storage failure and responsive grids',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});const out=path.resolve(__dirname,'../../../../tmp/admin-grid');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en']){
  const p=await browser.newPage();let owner='reader-a',writes=0;const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:1440,height:1000});await p.setRequestInterception(true);
  p.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();if(r.method()!=='GET')writes++;let data;const u=new URL(r.url());
   if(u.pathname.endsWith('/session'))data={id:owner,name:'Grid reader',role:'viewer',capabilities:['products','categories'].map(n=>({action:n+'.read',locales:['es','en']}))};
   else data={definition:{fields:[{name:'name',type:'text',label:{es:'Nombre',en:'Name'}},{name:'code',type:'code',label:{es:'C\u00f3digo',en:'Code'}},{name:'priceMinor',type:'money',label:{es:'Precio',en:'Price'}},{name:'privateNotes',type:'text',label:{es:'Privado',en:'Private'}},{name:'active',type:'checkbox',label:{es:'Activo',en:'Active'}}]},items:[{id:'row-1',version:1,state:'published',values:{name:'Arepa',code:'arepa',priceMinor:650,active:true}}],options:{},access:{canEdit:false,canPublish:false,fields:[]},pagination:{page:1,total:1,pageSize:25}};
   r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  const visit=()=>p.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  const open=async name=>{await p.evaluate(name=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(b=>b.textContent===name).click(),name);await p.waitForSelector('.column-grid tbody tr');};
  const headers=()=>p.$$eval('.workspace-table th',es=>es.map(e=>e.textContent));
  const choose=async text=>{await p.evaluate(text=>{const label=[...document.querySelectorAll('.column-grid-options label')].find(e=>e.textContent===text);label.querySelector('input').click();},text);};
  const product=locale==='es'?'Productos':'Products',category=locale==='es'?'Categor\u00edas':'Categories',code=locale==='es'?'C\u00f3digo':'Code',price=locale==='es'?'Precio':'Price';
  await visit();await open(product);assert.equal((await headers()).length,3);await p.click('.column-grid-picker summary');assert.equal(await p.$$eval('.column-grid-options label',es=>es.some(e=>/Privado|Private/.test(e.textContent))),false,'Redacted fields cannot be enabled');
  const before=await p.evaluate(()=>scrollY);await choose(code);await choose(price);assert.equal(await p.evaluate(()=>scrollY),before);assert.ok((await headers()).includes(code));assert.ok(await p.$eval('.workspace-table',e=>e.textContent.includes('$6.50')));assert.equal(await p.$$eval('tbody button',es=>es.length),1,'Reader retains view action only');
  await p.focus('.column-grid-picker summary');await p.keyboard.press('Escape');assert.equal(await p.$eval('.column-grid-picker',e=>e.open),false);
  await visit();await open(product);await p.waitForFunction(code=>[...document.querySelectorAll('th')].some(e=>e.textContent===code),{},code);
  await open(category);assert.equal((await headers()).includes(code),false,'Different module starts with its defaults');await open(product);assert.ok((await headers()).includes(code));
  owner='reader-b';await visit();await open(product);assert.equal((await headers()).includes(code),false,'Different user has separate preferences');
  owner='reader-a';await visit();await open(product);await p.waitForFunction(code=>[...document.querySelectorAll('th')].some(e=>e.textContent===code),{},code);
  await p.click('.column-grid-picker summary');await p.click('.column-grid-options button');assert.equal((await headers()).length,3);assert.equal(await p.evaluate(()=>localStorage.getItem('artisano:grid:v1:reader-a:products')),null);
  // Never allow an empty data grid; action column remains fixed.
  await choose(locale==='es'?'Estado':'Status');assert.equal(await p.$eval('.column-grid-options input:checked',e=>e.disabled),true);assert.equal((await headers()).length,2);
  await p.setViewport({width:390,height:950});await p.evaluate(()=>{document.querySelector('.column-grid-picker').open=true;});await choose(code);await choose(price);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:path.join(out,locale+'-390.png'),fullPage:true});
  // Corrupt saved values and disabled browser storage both recover to usable defaults.
  await p.evaluate(()=>localStorage.setItem('artisano:grid:v1:reader-a:products','{broken'));await visit();await open(product);assert.equal((await headers()).length,3);
  await p.evaluate(()=>{Storage.prototype.setItem=function(){throw Error('Storage unavailable');};});await p.click('.column-grid-picker summary');await choose(code);assert.ok((await headers()).includes(code));assert.equal(writes,0);assert.deepEqual(errors,[]);await p.close();
 }}finally{await browser.close();}
});
