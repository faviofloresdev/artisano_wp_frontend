const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Admin workspace uses available width, grouped mobile navigation and aligned responsive forms without mutations',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const out=path.resolve(__dirname,'../../../../tmp/admin-layout');await fs.mkdir(out,{recursive:true});
 try { for(const locale of ['es','en']) {
  const page=await browser.newPage();let writes=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setRequestInterception(true);page.on('request',r=>{
   if(!r.url().includes('/api/staff/'))return r.continue();if(r.method()!=='GET')writes++;
   const u=new URL(r.url());let data={};
   if(u.pathname.endsWith('/session'))data={name:'Favio Flores',role:'administrator',capabilities:['products','variants','categories','attributes','catalog-attributes','inventory','customers','shipping','taxes','plans','subscriptions','newsletter','finances','retailers','media','content','order'].map(n=>({action:n+'.read',locales:['es','en']}))};
   else if(u.pathname.endsWith('/dashboard'))data={generatedAt:'2026-12-21T16:00:00Z',period:{days:30,start:'2026-11-22',end:'2026-12-21',timeZone:'America/New_York'},orders:null,finances:null,customers:null};
   else if(u.pathname.includes('/manage/'))data={definition:{label:{es:'Productos',en:'Products'},fields:[['name','text','Nombre','Name'],['code','text','Código','Code'],['summary','textarea','Descripción','Description'],['ingredients','textarea','Ingredientes','Ingredients'],['allergens','textarea','Alérgenos','Allergens'],['storage','textarea','Conservación','Storage'],['preparation','textarea','Preparación','Preparation'],['active','checkbox','Activo','Active']].map(([name,type,es,en])=>({name,type,label:{es,en}})),publish:true},items:[{id:'22222222-2222-4222-8222-222222222222',version:1,state:'published',values:{name:'Arepa de queso',code:'arepa-queso',summary:'Arepas para compartir.',ingredients:'Maíz, queso',allergens:'Leche',active:true}}],options:{},access:{canEdit:true,canPublish:true,fields:['*']},pagination:{page:1,total:1,pageSize:25}};
   else if(u.pathname.endsWith('/categories'))data={items:[]};
   r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No document horizontal overflow');
  for(const width of [320,390,768,1024,1440,1920]) {
   await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await page.waitForSelector('.workspace-home');await noOverflow();
   if([390,1440].includes(width))await page.screenshot({path:path.join(out,`${locale}-home-${width}.png`),fullPage:true});
   if(width<=760){assert.equal(await page.$eval('#workspace-navigation',e=>getComputedStyle(e).display),'none');await page.click('.workspace-menu-toggle');assert.equal(await page.$eval('.workspace-menu-toggle',e=>e.getAttribute('aria-expanded')),'true');await noOverflow();}
   await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(b=>b.textContent=== (document.documentElement.lang==='es'?'Productos':'Products')).click());
   await page.waitForSelector('[data-management-resource=products] .workspace-table tbody button');await noOverflow();
   if(width<=760)assert.equal(await page.$eval('.workspace-menu-toggle',e=>e.getAttribute('aria-expanded')),'false');
   if(width>=1024)assert.ok(await page.$eval('.management-editor',e=>Math.abs(e.getBoundingClientRect().right-(innerWidth-parseFloat(getComputedStyle(e.parentElement).paddingRight)))<2),'Panel fills available content width');
   const aligned=await page.evaluate(()=>{const form=document.querySelector('.management-search'),button=form.parentElement.querySelector(':scope>button:not([data-admin-refresh])');return Math.abs(form.getBoundingClientRect().bottom-button.getBoundingClientRect().bottom)<2;});if(width>=768)assert.ok(aligned,'Search and create action share bottom alignment');
   await page.click('.workspace-table tbody button');await page.waitForSelector('.management-form');await noOverflow();
   if(width>=1440){const sideBySide=await page.$eval('.management-form-section',e=>{const h=e.querySelector('header').getBoundingClientRect(),f=e.querySelector('.management-fields').getBoundingClientRect();return f.left>h.right&&Math.abs(h.top-f.top)<2;});assert.ok(sideBySide,'Section descriptions use left column on wide desktop');}
   if([390,1440,1920].includes(width))await page.screenshot({path:path.join(out,`${locale}-product-${width}.png`),fullPage:true});
  }
  assert.equal(writes,0,'Layout navigation never writes data');assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
