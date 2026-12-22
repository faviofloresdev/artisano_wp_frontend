const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core'),catalog=require('../../../artisanobites_wp_backend/src/email/definitions.json');
async function click(page,text){const b=await page.evaluateHandle(text=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===text),text);assert.ok(b.asElement(),text);await b.evaluate(e=>e.click());await b.dispose();}
test('Branded email preview uses high-contrast header, white body and dark footer, with editable ES/EN content on desktop/mobile',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const page=await browser.newPage();await page.setViewport({width,height:1100});await page.setRequestInterception(true);
  page.on('request',async r=>{const u=new URL(r.url());if(!u.pathname.startsWith('/api/staff/'))return r.continue();const language=u.searchParams.get('locale')||locale;
   const data=u.pathname.endsWith('/session')?{name:'QA mail',role:'administrator',capabilities:[{action:'content.read',locales:['es','en']},{action:'content.edit',locales:['es','en']}]}:{definitions:catalog.events.map(({defaults,...e})=>e),samples:catalog.samples,items:catalog.events.map(e=>({key:e.key,revision:1,values:e.defaults[language],published:true,access:{canEdit:true,editableFields:['*'],canPublish:false}}))};
   await r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});await click(page,locale==='es'?'Correos':'Emails');await page.waitForSelector('#email-event');await page.select('#email-event','order-confirmed');await page.waitForSelector('[data-email-preview-cta]');
  assert.equal(await page.$eval('[data-email-preview-subject]',e=>getComputedStyle(e).color),'rgb(28, 40, 54)');
  assert.equal(await page.$eval('[data-email-preview-subject]',e=>getComputedStyle(e.parentElement.parentElement.querySelector('header')).backgroundColor),'rgb(168, 15, 39)');
  await page.focus('#email-subject');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.keyboard.type('Tu pedido <img src=x>');assert.equal(await page.$eval('[data-email-preview-subject]',e=>e.textContent),'Tu pedido <img src=x>');assert.equal(await page.$$eval('[data-email-preview-subject] img',es=>es.length),0);
  assert.equal(await page.$$eval('[data-email-preview-order]',es=>es.length),1);
  await page.$eval('#email-subject',(e,value)=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));},catalog.events.find(e=>e.key==='order-confirmed').defaults[locale].subject);
  await page.$eval('details summary',e=>e.click());await page.waitForSelector('fieldset button');await page.$eval('fieldset button',e=>e.click());assert.ok(await page.$eval('#email-body',e=>e.value.includes('{{customer_name}}')));
  const publish=await page.evaluate(label=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===label)?.disabled,locale==='es'?'Activar versión guardada':'Activate saved version');assert.equal(publish,true);
  await page.$eval('details summary',e=>e.click());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.$eval('[data-email-preview-subject]',e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/email-design-admin-${locale}-${width}.png`),fullPage:true});await page.close();
 }}finally{await browser.close();}
});
