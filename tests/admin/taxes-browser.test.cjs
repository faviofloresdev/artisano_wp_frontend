const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core');
const definition=require('../../../artisanobites_wp_backend/dist/src/management/definitions').definitions.taxes;
async function fixture(browser,{locale='es',width=1440,expired=false,reader=false}={}){
 const page=await browser.newPage(),state={expired,reader,rows:[],writes:[],signouts:0,factors:0,fail:null};await page.setViewport({width,height:1000});await page.setRequestInterception(true);
 page.on('request',r=>{if(!r.url().includes('/api/staff/'))return r.continue();const url=new URL(r.url());let body,status=200;
  if(url.pathname.endsWith('/session'))body={data:{name:'Tax fixture',role:reader?'viewer':'administrator',capabilities:[{action:'taxes.read',locales:['es','en']}]}};
  else if(url.pathname.endsWith('/auth/sign-out')){state.signouts++;body={success:true};}
  else if(url.pathname.endsWith('/auth/sign-in/email'))body={twoFactorRedirect:true};
  else if(url.pathname.endsWith('/auth/two-factor/verify-totp')){state.expired=false;state.factors++;body={success:true};}
  else if(r.method()==='POST'){
   const input=JSON.parse(r.postData());state.writes.push(input);
   if(state.fail){status=state.fail==='TAX_RULE_OVERLAP'?409:state.fail==='STAFF_RECENT_MFA_REQUIRED'?403:503;body={error:{code:state.fail}};state.fail=null;}
   else{const row={id:url.pathname.split('/').at(-1),version:input.version+1,state:'published',values:input.values};state.rows=[row];body={data:row};}
  }else body={data:{definition,items:state.rows,options:{products:[{id:'11111111-1111-4111-8111-111111111111',label:'Selected product'}]},access:{canEdit:!state.expired&&!reader,canArchive:!state.expired&&!reader,canPublish:false,requiresReauth:state.expired,fields:['*']},pagination:{page:1,total:state.rows.length,pageSize:25}}};
  return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
 await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(e=>/Impuestos|Taxes/.test(e.textContent)).click());await page.waitForSelector('[data-management-resource=taxes]');await page.waitForFunction(()=>!document.querySelector('.management-editor [role=status]')?.textContent.includes('Cargando'));
 return{page,state};
}
const create=page=>page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>/Crear impuesto|Create tax/.test(e.textContent)).click());
test('Taxes: renew expired access with sign-in and MFA, create, percentage validation, save retry, overlap error and responsive form',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const locale of ['es','en'])for(const width of [1440,390]){
  const{page,state}=await fixture(browser,{locale,width,expired:true});assert.ok(await page.$('.management-reauth'));assert.equal(await page.$$eval('button',es=>es.some(e=>/Crear impuesto|Create tax/.test(e.textContent))),false);
  await page.click('.management-reauth button');await page.waitForSelector('#staff-password');assert.equal(state.signouts,1);assert.equal(state.writes.length,0);
  await page.type('#staff-email','tax-fixture@example.invalid');await page.type('#staff-password','Fixture-only-password!');await page.click('.contact-form button[type=submit]');await page.waitForSelector('[data-authenticator-code]');await page.type('#staff-code','123456');await page.click('.contact-form button[type=submit]');await page.waitForSelector('[data-management-resource=taxes]');await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>/Crear impuesto|Create tax/.test(e.textContent)));assert.equal(state.factors,1);
  await create(page);await page.waitForSelector('#manage-rateBps');assert.equal(await page.$('#management-language'),null);assert.equal(await page.$eval('#manage-rateBps',e=>e.value),'');assert.equal(await page.$eval('#manage-rateBps',e=>e.required),true);assert.equal(await page.$eval('#manage-state',e=>e.value),'FL');assert.ok(await page.$eval('#manage-productId option:first-child',e=>/Todos los productos|All products/.test(e.textContent)));
  await page.type('#manage-name','Florida configured tax');await page.type('#manage-rateBps','7');assert.equal(await page.$eval('[data-tax-summary]>strong',e=>e.textContent),'7%');
  await page.type('#manage-postalCode','ABC');await page.click('#manage-name');await page.waitForSelector('#manage-postalCode-error');assert.ok(await page.$eval('#manage-postalCode-error',e=>/5/.test(e.textContent)));await page.click('.management-form button[type=submit]');assert.equal(state.writes.length,0);
  await page.focus('#manage-postalCode');await page.keyboard.down('Control');await page.keyboard.press('KeyA');await page.keyboard.up('Control');await page.keyboard.press('Backspace');await page.click('#manage-name');assert.equal(await page.$eval('#manage-postalCode',e=>e.validity.valid),true);
  state.fail='SERVICE_UNAVAILABLE';await page.click('.management-form button[type=submit]');await page.waitForSelector('[data-admin-alert=error]');assert.equal(state.writes.length,1);assert.equal(await page.$eval('#manage-name',e=>e.value),'Florida configured tax');await page.waitForFunction(()=>document.querySelector('.management-form button[type=submit]')?.disabled===false);
  await page.click('.management-form button[type=submit]');await page.waitForSelector('[data-admin-alert=success]');await page.waitForFunction(()=>document.querySelector('.management-form button[type=submit]')?.disabled===false);assert.equal(state.writes.length,2);assert.equal(state.writes[0].requestId,state.writes[1].requestId);assert.equal(state.writes[1].values.rateBps,700);assert.equal(state.writes[1].values.productId,'');
  await page.select('#manage-productId','11111111-1111-4111-8111-111111111111');await page.type('#manage-postalCode','34109');state.fail='TAX_RULE_OVERLAP';await page.click('.management-form button[type=submit]');await page.waitForFunction(()=>[...document.querySelectorAll('[data-admin-alert=error]')].some(e=>/impuesto activo|active tax/.test(e.textContent)));assert.equal(await page.$eval('#manage-postalCode',e=>e.value),'34109');assert.ok(await page.$eval('[data-tax-summary]',e=>e.textContent.includes('Selected product')));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.evaluate(()=>{scrollTo(0,0);return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/taxes-form-${locale}-${width}.png`),fullPage:true});await page.close();
 }
 }finally{await browser.close();}
});

test('Taxes: read-only access has no create or renewal action; MFA expiring during editing preserves values and exposes renewal',{timeout:60000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  let{page,state}=await fixture(browser,{reader:true});assert.equal(await page.$('.management-reauth'),null);assert.equal(await page.$$eval('button',es=>es.some(e=>/Crear impuesto|Create tax/.test(e.textContent))),false);await page.close();
  ({page,state}=await fixture(browser));await create(page);await page.waitForSelector('#manage-rateBps');await page.type('#manage-name','Pending tax');await page.type('#manage-rateBps','0');state.fail='STAFF_RECENT_MFA_REQUIRED';await page.click('.management-form button[type=submit]');await page.waitForSelector('.management-reauth');assert.equal(await page.$eval('#manage-name',e=>e.value),'Pending tax');assert.equal(await page.$eval('#manage-rateBps',e=>e.value),'0');assert.equal(await page.$eval('#manage-name',e=>e.disabled),true);assert.equal(state.writes[0].values.rateBps,0);assert.equal(state.signouts,0);await page.close();
 }finally{await browser.close();}
});
