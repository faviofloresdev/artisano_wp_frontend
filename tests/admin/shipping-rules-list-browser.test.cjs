const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core');
const definition=require('../../../artisanobites_wp_backend/dist/src/management/definitions').definitions.shipping;
test('Shipping list: useful default columns, calculated charges, accurate states, optional columns and aligned actions',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const locale of ['es','en'])for(const width of [1440,390]){
  const rows=[['Florida fixed','fixed',true,'published'],['Included inactive','included',false,'published'],['UPS rate','carrier',true,'published'],['Old rule','fixed',true,'archived']].map(([name,mode,active,state],i)=>({id:`11111111-1111-4111-8111-11111111111${i}`,version:1,state,values:{name,mode,active,feeMinor:850,packagingMinor:200,subsidyMinor:150,carrier:'UPS',refrigerant:'Cold packaging',notes:'Delivery notes'}}));
  const page=await browser.newPage();await page.setViewport({width,height:1000});await page.setRequestInterception(true);page.on('request',r=>{
   if(!r.url().includes('/api/staff/'))return r.continue();const session=r.url().includes('/session'),url=new URL(r.url()),filtered=rows.filter(row=>(url.searchParams.get('includeArchived')==='true'||row.state!=='archived')&&row.values.name.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase()));
   return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data:session?{name:'Shipping manager',role:'administrator',capabilities:[{action:'shipping.read',locales:['es','en']}]}:{definition,items:filtered,options:{},access:{canEdit:true,canPublish:false,canArchive:true,fields:['*']},pagination:{page:1,total:filtered.length,pageSize:25}}})});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Configuraci.* de env|Shipping settings/.test(e.textContent)).click());await page.waitForSelector('.workspace-table tbody tr');
  assert.deepEqual(await page.$$eval('.workspace-table th',es=>es.map(e=>e.dataset.column)),['identity','field:mode','shipping-charge','record-status','actions']);
  assert.equal(await page.$eval('.shipping-list-guide',e=>e.open),false);
  assert.equal(await page.$$eval('.workspace-table tbody tr',es=>es.length),3);
  const cells=await page.$$eval('.workspace-table tbody tr',es=>es.map(e=>({charge:e.querySelector('[data-column=shipping-charge]').textContent,state:e.querySelector('[data-column=record-status]').textContent})));
  assert.ok(cells[0].charge.includes('$9.00'));assert.ok(cells[0].charge.includes('ARTISANO'));assert.ok(cells[0].charge.includes('$1.50'));assert.ok(cells[1].charge.includes('$0.00'));assert.ok(/ARTISANO cubre todo|ARTISANO covers all/.test(cells[1].charge));assert.ok(/Inactiva|Inactive/.test(cells[1].state));assert.ok(/Por cotizar|Awaiting rate/.test(cells[2].charge));assert.ok(!cells[2].charge.includes('$0.00'));
  const aligned=await page.evaluate(()=>[...document.querySelectorAll('.workspace-table tbody tr')].every(row=>{const buttons=[...row.querySelectorAll('.grid-row-actions button')].map(e=>e.getBoundingClientRect());return Math.max(...buttons.map(r=>r.top))-Math.min(...buttons.map(r=>r.top))<2;}));assert.ok(aligned);
  await page.click('.column-grid-picker summary');await page.evaluate(()=>[...document.querySelectorAll('.column-grid-options label')].find(e=>/Costo del env|Shipping cost/.test(e.textContent)).querySelector('input').click());assert.ok(await page.$('.workspace-table th[data-column="field:feeMinor"]'));
  await page.click('.column-grid-options button');assert.equal(await page.$('.workspace-table th[data-column="field:feeMinor"]'),null);await page.click('.column-grid-picker summary');
  await page.click('.management-archive-filter input');await page.waitForFunction(()=>document.querySelectorAll('.workspace-table tbody tr').length===4);assert.ok(await page.$eval('.workspace-table tbody tr:last-child',e=>/Archivado|Archived/.test(e.textContent)));assert.equal(await page.$$eval('.workspace-table tbody tr:last-child .management-delete',es=>es.length),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/shipping-list-${locale}-${width}.png`),fullPage:true});
  await page.type('#management-search','UPS');await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelectorAll('.workspace-table tbody tr').length===1);assert.ok(await page.$eval('.workspace-table tbody tr',e=>e.textContent.includes('UPS rate')));await page.close();
 }
 }finally{await browser.close();}
});
