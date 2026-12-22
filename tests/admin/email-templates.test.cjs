const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {createHmac}=require('node:crypto');
const puppeteer=require('puppeteer-core');
const base=process.env.ADMIN_TEST_BASE_URL||'http://127.0.0.1:3000';
let browser,page,publicPage;const errors=[];
function totp(secret){let bits='';for(const c of secret.replace(/=+$/,''))bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=createHmac('sha1',Buffer.from(bits.match(/.{8}/g).map(x=>parseInt(x,2)))).update(counter).digest();return((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).toString().padStart(6,'0');}
async function button(label){const handle=await page.evaluateHandle(label=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===label),label);assert.ok(handle.asElement(),label);await handle.evaluate(e=>e.click());await handle.dispose();}
async function status(text){await page.waitForFunction(text=>[...document.querySelectorAll('[role=status]')].some(e=>e.textContent.includes(text)),{},text);}
async function setTitle(value){await page.click('#cms-title',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#cms-title',value);}
before(async()=>{const fixture=JSON.parse(await fs.readFile(path.resolve('../../tmp/backend/cms-browser-fixture.json'),'utf8'));assert.equal(fixture.purpose,'Isolated browser-test identity only');browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();publicPage=await browser.newPage();await page.bringToFront();page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:1000});await page.goto(base+'/admin',{waitUntil:'networkidle0'});await page.waitForSelector('#staff-email');await page.type('#staff-email',fixture.email);await page.type('#staff-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('#enroll-password');await page.type('#enroll-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-setup-key');await page.type('#staff-code',totp(await page.$eval('.admin-setup-key',e=>e.textContent)));await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-backup-list');await page.$eval('main button',e=>e.click());await page.waitForSelector('.workspace-home');await button('Correos');await page.waitForSelector('#email-subject');},{timeout:60000});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});


async function field(id,value){await page.focus(id);await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.keyboard.press('Backspace');if(value)await page.type(id,value);}
async function choose(key,language='es'){if(await page.$eval('#email-language',e=>e.value)!==language){await page.select('#email-language',language);await page.waitForFunction(()=>!document.querySelector('#email-event')?.disabled);}await page.select('#email-event',key);await page.waitForFunction(()=>!!document.querySelector('#email-subject')?.value);}
test('MAIL-UI-01 private editor, preview variables, draft activation and bilingual separation',async()=>{
 assert.equal(await page.$$eval('#email-event option',es=>es.length),18);assert.equal(await page.$eval('[data-email-connected]',e=>e.dataset.emailConnected),'true');
 await field('#email-subject','Hola {{customer_name}}');assert.equal(await page.$eval('[data-email-preview-subject]',e=>e.textContent),'Hola Alex');
 await field('#email-internalTo','internal@example.invalid');await button('Guardar borrador');await status('Borrador guardado');await button('Activar versión guardada');await status('Versión guardada activada');
 await choose('contact-internal','en');assert.notEqual(await page.$eval('#email-subject',e=>e.value),'Hola {{customer_name}}');
 await choose('contact-internal');assert.equal(await page.$eval('#email-internalTo',e=>e.value),'internal@example.invalid');await button('Restaurar predeterminada');await status('Se restauró');
 await choose('order-shipped');assert.equal(await page.$('#email-internalTo'),null);assert.equal(await page.$eval('[data-email-connected]',e=>e.dataset.emailConnected),'true');
 await field('#email-body','Seguimiento: ');await button('{{tracking_number}}');assert.equal(await page.$eval('[data-email-preview-body]',e=>e.textContent),'Seguimiento: TRACK-EXAMPLE');await button('Guardar borrador');await status('Borrador guardado');
});
test('MAIL-UI-02 stale revision preserves edits, reload recovers and unsaved module changes require confirmation',async()=>{
 await choose('contact-internal');await field('#email-subject','Conservar mi borrador');
 const code=await page.evaluate(async()=>{const listing=await fetch('/api/staff/email-templates?locale=es').then(r=>r.json()),row=listing.data.items.find(r=>r.key==='contact-internal');return fetch('/api/staff/email-templates/contact-internal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locale:'es',revision:row.revision,requestId:crypto.randomUUID(),operation:'save',data:{subject:'Otra edición'}})}).then(r=>r.status);});assert.equal(code,200);
 await button('Guardar borrador');await status('Otra persona');assert.equal(await page.$eval('#email-subject',e=>e.value),'Conservar mi borrador');
 page.once('dialog',d=>d.dismiss());await button('Categorías');assert.ok(await page.$('[data-email-editor]'));
 page.once('dialog',d=>d.accept());await button('Recargar');await page.waitForFunction(()=>document.querySelector('#email-subject')?.value==='Otra edición');
});
test('MAIL-UI-03 lost response retries the same UUID without duplicate change',async()=>{
 await field('#email-subject','Recuperación segura');let dropped=false;const ids=[];await page.setRequestInterception(true);page.on('request',async r=>{
 if(r.method()==='POST'&&r.url().endsWith('/api/staff/email-templates/contact-internal')){const body=JSON.parse(r.postData());ids.push(body.requestId);if(!dropped){dropped=true;const response=await fetch(r.url(),{method:'POST',headers:{'Content-Type':'application/json',Origin:base,Cookie:r.headers().cookie},body:r.postData()});assert.equal(response.status,200);return r.abort('failed');}}
 return r.continue();});
 await button('Guardar borrador');await status('No se pudo');assert.equal(await page.$eval('#email-subject',e=>e.value),'Recuperación segura');await button('Guardar borrador');await status('Borrador guardado');assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);page.removeAllListeners('request');await page.setRequestInterception(false);
});
test('MAIL-UI-04 ES/EN screens, no overflow and anonymous BFF rejects access',async()=>{
 const out=path.resolve('../../tmp/email_templates_2026-12-08');await fs.mkdir(out,{recursive:true});
 for(const lang of ['es','en']){await choose('contact-internal',lang);for(const width of [320,390,768,1440]){await page.setViewport({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang+width);if(width===390||width===1440)await page.screenshot({path:path.join(out,`emails-${lang}-${width}.png`),fullPage:true});}}
 assert.equal((await fetch(base+'/api/staff/email-templates?locale=es')).status,401);
});
