const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),puppeteer=require('puppeteer-core');
test('Admin variants expose bilingual presentation names together',async()=>{
 const definition=require('../../../artisanobites_wp_backend/dist/src/management/definitions').definitions.variants;
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{const page=await browser.newPage();await page.setRequestInterception(true);page.on('request',r=>{
  if(!r.url().includes('/api/staff/'))return r.continue();const session=r.url().includes('/session');
  return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data:session?{name:'Presentation editor',role:'administrator',capabilities:[{action:'variants.read',locales:['es','en']}]}:{definition,items:[],options:{products:[],shipping:[]},access:{canEdit:true,canPublish:true,fields:['*']},pagination:{page:1,total:0,pageSize:25}}})});
 });await page.goto('http://127.0.0.1:3000/admin',{waitUntil:'networkidle0'});
 await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar button')].find(e=>e.textContent.trim()==='Presentaciones y precios').click());
 await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent==='Nuevo registro'&&!e.disabled));await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent==='Nuevo registro').click());
 await page.waitForSelector('#manage-presentationLabelEs');assert.ok(await page.$('#manage-galleryUrls'));assert.ok(await page.$('#manage-imageAlt'));assert.ok(await page.$('#manage-presentationLabelEn'));assert.equal(await page.$('#management-language'),null);
 await page.type('#manage-presentationLabelEs','Botella de 500 ml');await page.type('#manage-presentationLabelEn','500 ml bottle');assert.equal(await page.$eval('#manage-presentationLabelEs',e=>e.validity.valid),true);
 }finally{await browser.close();}
});
test('Public product detail distinguishes Coca-Cola sizes and prices without moving the viewport or enabling sold-out purchases',async()=>{
 const fixture=JSON.parse(await fs.readFile(path.resolve(__dirname,'../../../../tmp/presentation-public-fixture.json'),'utf8'));
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [1440,390]){
  const page=await browser.newPage();await page.setViewport({width,height:1000});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto('http://127.0.0.1:3000/es/tienda/'+fixture.slug,{waitUntil:'networkidle0'});assert.equal(response.status(),200);await page.waitForSelector('[data-presentations] input[type=radio]');
  const labels=await page.$$eval('[data-presentations] label span',es=>es.map(e=>e.textContent));assert.deepEqual([...labels].sort(),['355 ml','500 ml','2 L'].sort());
  await page.$eval('[data-presentations]',e=>e.scrollIntoView({block:'center'}));
  for(let i=0;i<labels.length;i++){
   const before=await page.evaluate(()=>scrollY);await page.$$eval('[data-presentations] input',(es,i)=>es[i].click(),i);
   assert.equal(await page.$$eval('[data-presentations] input',es=>es.filter(e=>e.checked).length),1);
   const state=await page.$$eval('[data-presentations] label',(es,i)=>({checked:es[i].querySelector('input').checked,price:es[i].querySelector('small').textContent.split(' · ')[0]}),i);
   assert.equal(state.checked,true);assert.ok((await page.$eval('[data-purchase-box] p[class*=price]',e=>e.textContent)).includes(state.price));assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<2);
   const variantId=await page.$$eval('[data-presentations] input',(es,i)=>es[i].value,i);if(fixture.soldOutIds.includes(variantId))assert.equal(await page.$eval('[data-purchase-box] button.brand-cta',e=>e.disabled),true);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/presentation-public-${width}.png`),fullPage:true});await page.close();
 }}finally{await browser.close();}
});
