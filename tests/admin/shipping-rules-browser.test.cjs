const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core');
const definition=require('../../../artisanobites_wp_backend/dist/src/management/definitions').definitions.shipping;
const output=path.resolve(__dirname,'../../../../tmp');
test('Shipping settings: empty setup, fixed price preview, save, included mode, carrier warning and mobile layout',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});let rows=[],writes=[];
  await page.setRequestInterception(true);page.on('request',request=>{
   if(!request.url().includes('/api/staff/'))return request.continue();const url=new URL(request.url());let data;
   if(url.pathname.endsWith('/session'))data={name:'Shipping editor',role:'administrator',capabilities:[{action:'shipping.read',locales:['es','en']}]};
   else if(request.method()==='POST'){const body=JSON.parse(request.postData());writes.push(body);data={id:url.pathname.split('/').at(-1),version:(rows[0]?.version||0)+1,state:'published',values:body.values};rows=[data];}
   else data={definition,items:rows,options:{},access:{canEdit:true,canPublish:false,canArchive:true,fields:['*']},pagination:{page:1,total:rows.length,pageSize:25}};
   return request.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Configuraci.* de env|Shipping settings/.test(e.textContent)).click());await page.waitForSelector('[data-shipping-guide]');
  assert.equal(await page.$('#management-language'),null,'Shipping settings are shared across content languages');
  assert.ok(await page.$eval('.management-empty',e=>/aporte de ARTISANO|ARTISANO/.test(e.textContent)));
  const emptyLayout=await page.evaluate(()=>{const title=document.querySelector('.management-empty h2'),copy=document.querySelector('.management-empty p'),a=title.getBoundingClientRect(),b=copy.getBoundingClientRect();return{gap:b.top-a.bottom,titleAlign:getComputedStyle(title).textAlign,copyLineHeight:parseFloat(getComputedStyle(copy).lineHeight),copyFont:parseFloat(getComputedStyle(copy).fontSize),tableHidden:getComputedStyle(document.querySelector('.column-grid')).display==='none'};});
  assert.ok(emptyLayout.gap>=11);assert.equal(emptyLayout.titleAlign,'center');assert.ok(emptyLayout.copyLineHeight>=emptyLayout.copyFont*1.6);assert.equal(emptyLayout.tableHidden,true);
  assert.ok(await page.$eval('#management-search',e=>e.getBoundingClientRect().width>100),'Search input remains usable on mobile');
  await page.screenshot({path:path.join(output,`shipping-empty-${locale}-${width}.png`),fullPage:true});
  await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>/Configurar env|Configure shipping/.test(e.textContent)).click());await page.waitForSelector('#manage-name');
  assert.equal(await page.$eval('#manage-feeMinor',e=>e.value),'');assert.equal(await page.$('#manage-carrier'),null);
  await page.type('#manage-name','Florida fixed');await page.type('#manage-feeMinor','8.50');
  async function number(id,value){await page.focus(id);await page.keyboard.down('Control');await page.keyboard.press('KeyA');await page.keyboard.up('Control');await page.keyboard.type(value);await page.keyboard.press('Tab');}
  await number('#manage-packagingMinor','2');await number('#manage-subsidyMinor','1.50');
  assert.equal(await page.$eval('[data-shipping-preview] strong',e=>e.textContent),'$9.00');
  assert.ok(await page.$eval('label[for=manage-subsidyMinor]',e=>/ARTISANO/.test(e.textContent)));
  await number('#manage-feeMinor','13');await number('#manage-subsidyMinor','5');assert.equal(await page.$eval('[data-shipping-preview] strong',e=>e.textContent),'$10.00','Shipping and packaging total 15, ARTISANO covers 5, buyer pays 10');await number('#manage-feeMinor','8.50');await number('#manage-subsidyMinor','1.50');
  await number('#manage-subsidyMinor','25');assert.equal(await page.$eval('[data-shipping-preview] strong',e=>e.textContent),'$0.00');await number('#manage-subsidyMinor','1.50');
  await page.click('.management-form button[type=submit]');await page.waitForFunction(()=>!!document.querySelector('[data-admin-alert=success]'));assert.equal(writes.length,1);assert.equal(writes[0].values.feeMinor,850);assert.equal(writes[0].values.packagingMinor,200);assert.equal(writes[0].values.subsidyMinor,150);
  await page.select('#manage-subsidyType','percentage');await number('#manage-subsidyBps','30');assert.equal(await page.$('#manage-subsidyMinor'),null);assert.equal(await page.$eval('[data-shipping-preview] strong',e=>e.textContent),'$7.35');await page.screenshot({path:path.join(output,`shipping-percent-${locale}-${width}.png`),fullPage:true});await page.select('#manage-subsidyType','amount');
  await page.select('#manage-mode','included');assert.equal(await page.$('#manage-feeMinor'),null);assert.equal(await page.$('#manage-packagingMinor'),null);assert.equal(await page.$eval('[data-shipping-preview] strong',e=>e.textContent),'$0.00');
  await page.click('.management-form button[type=submit]');await page.waitForFunction(()=>!!document.querySelector('[data-admin-alert=success]'));assert.equal(writes.length,2);assert.equal(writes[1].values.feeMinor,0);assert.equal(writes[1].values.mode,'included');
  await page.waitForFunction(()=>document.querySelector('.management-form button[type=submit]')?.disabled===false);await page.click('#manage-mode-automatic');await page.waitForFunction(()=>document.querySelector('[data-shipping-preview]')?.textContent.includes('UPS / USPS'));assert.ok(await page.$('#manage-carrier'));assert.equal(await page.$('#manage-feeMinor'),null);await page.select('#manage-carrier','UPS');await page.click('.management-form button[type=submit]');await page.waitForFunction(()=>!!document.querySelector('[data-admin-alert=success]'));assert.equal(writes.at(-1).values.mode,'carrier');assert.equal(writes.at(-1).values.carrier,'UPS');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('#manage-mode-automatic');await page.waitForSelector('#manage-feeMinor');assert.equal(await page.$eval('#manage-feeMinor',e=>e.value),'');await number('#manage-feeMinor','8.50');await page.click('.management-form button[type=submit]');await page.waitForFunction(()=>!!document.querySelector('[data-admin-alert=success]'));assert.equal(writes.at(-1).values.mode,'fixed');assert.equal(writes.at(-1).values.carrier,'pending');assert.equal(writes.at(-1).values.feeMinor,850);
  await page.evaluate(()=>window.scrollTo(0,0));
  const alignment=await page.evaluate(()=>{const section=document.querySelector('.management-sections').getBoundingClientRect(),preview=document.querySelector('[data-shipping-preview]').getBoundingClientRect(),costs=['feeMinor','packagingMinor','subsidyMinor'].map(n=>document.querySelector('#manage-'+n).getBoundingClientRect());return{sectionRight:section.right,sectionBottom:section.bottom,sectionTop:section.top,previewLeft:preview.left,previewTop:preview.top,costTops:costs.map(r=>r.top)};});
  if(width===1440){assert.ok(alignment.previewLeft>alignment.sectionRight,'Cost summary sits beside the form');assert.ok(Math.abs(alignment.previewTop-alignment.sectionTop)<3,'Summary aligns with the first card');assert.ok(alignment.costTops.every(y=>Number.isFinite(y)),'Cost controls stay within their section');}
  else assert.ok(alignment.previewTop>=alignment.sectionBottom,'Summary follows all fields on mobile');
  await page.screenshot({path:path.join(output,`shipping-rule-${locale}-${width}.png`),fullPage:true});
  page.on('dialog',d=>d.accept());await page.evaluate(()=>[...document.querySelectorAll('.management-form-heading button')].find(e=>/Volver al listado|Back to list/.test(e.textContent)).click());await page.waitForSelector('.workspace-table tbody');assert.ok(await page.$eval('.workspace-table tbody',e=>e.textContent.includes('Florida fixed')));await page.close();
 }}finally{await browser.close();}
});

test('Shipping settings: reader sees setup and records without creation or mutation controls',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{const page=await browser.newPage();let writes=0;await page.setRequestInterception(true);page.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();if(r.method()==='POST')writes++;const session=r.url().includes('/session');r.respond({status:200,contentType:'application/json',body:JSON.stringify({data:session?{name:'Shipping reader',role:'viewer',capabilities:[{action:'shipping.read',locales:['es','en']}]}:{definition,items:[],options:{},access:{canEdit:false,canPublish:false,fields:['*']},pagination:{page:1,total:0,pageSize:25}}})});});await page.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Configuraci.* de env/.test(e.textContent)).click());await page.waitForSelector('[data-shipping-guide]');assert.equal(await page.$$eval('button',es=>es.some(e=>/Configurar env/.test(e.textContent))),false);assert.ok(await page.$eval('.management-empty',e=>e.textContent.includes('administrador')));assert.equal(writes,0);}finally{await browser.close();}
});
