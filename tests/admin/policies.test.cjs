const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {createHmac}=require('node:crypto');
const puppeteer=require('puppeteer-core');
const base=process.env.ADMIN_TEST_BASE_URL||'http://127.0.0.1:3000';
let browser,page,publicPage;const errors=[];
function totp(secret){let bits='';for(const c of secret.replace(/=+$/,''))bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=createHmac('sha1',Buffer.from(bits.match(/.{8}/g).map(x=>parseInt(x,2)))).update(counter).digest();return((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).toString().padStart(6,'0');}
async function button(label){const handle=await page.evaluateHandle(label=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===label||e.getAttribute('aria-label')===label),label);assert.ok(handle.asElement(),label);await handle.evaluate(e=>e.click());await handle.dispose();}
async function status(text){await page.waitForFunction(text=>[...document.querySelectorAll('[role=status]')].some(e=>e.textContent.includes(text)),{},text);}
async function setTitle(value){await page.click('#cms-title',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#cms-title',value);}
before(async()=>{const fixture=JSON.parse(await fs.readFile(path.resolve('../../tmp/backend/cms-browser-fixture.json'),'utf8'));assert.equal(fixture.purpose,'Isolated browser-test identity only');browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();publicPage=await browser.newPage();await page.bringToFront();page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:1000});await page.goto(base+'/admin',{waitUntil:'networkidle0'});await page.waitForSelector('#staff-email');await page.type('#staff-email',fixture.email);await page.type('#staff-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('#enroll-password');await page.type('#enroll-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-setup-key');await page.type('#staff-code',totp(await page.$eval('.admin-setup-key',e=>e.textContent)));await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-backup-list');await page.$eval('main button',e=>e.click());await page.waitForSelector('.workspace-home');await button('Contenido de la web');await page.waitForSelector('#cms-title, #cms-text');},{timeout:60000});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});

const routes={es:{privacy:'privacidad',terms:'terminos-y-condiciones'},en:{privacy:'privacy',terms:'terms'}};
async function choose(key,lang='es'){
 if(await page.$eval('#cms-language',e=>e.value)!==lang){await page.select('#cms-language',lang);await page.waitForFunction(()=>!!document.querySelector('#cms-section')?.options.length&&!document.querySelector('#cms-section')?.disabled);}
 await page.select('#cms-section',key);await page.waitForSelector('[data-policy-editor-help]');
 await page.waitForFunction(()=>!!document.querySelector('#cms-item-0-title')?.value);
}
async function openPolicy(key,lang='es'){await publicPage.goto(`${base}/${lang}/${routes[lang][key]}`,{waitUntil:'networkidle0'});}
test('POLICY-01 unpublished copy stays private, draft is separate, publication is bilingual',async()=>{
 await choose('privacy');assert.equal(await page.$$eval('.cms-items fieldset',e=>e.length),10);
 await openPolicy('privacy');assert.equal(await publicPage.$eval('[data-policy-page]',e=>e.dataset.policyReady),'false');
 await setTitle('Privacidad revisada QA');await button('Guardar borrador');await status('Borrador guardado');
 await openPolicy('privacy');assert.equal(await publicPage.$eval('[data-policy-page]',e=>e.dataset.policyReady),'false');
 await button('Publicar versión guardada');await status('Versión publicada');await openPolicy('privacy');
 assert.equal(await publicPage.$eval('h1',e=>e.textContent),'Privacidad revisada QA');
 await openPolicy('privacy','en');assert.equal(await publicPage.$eval('[data-policy-page]',e=>e.dataset.policyReady),'false');
});
test('POLICY-02 reorder clauses and save; private changes never replace the published version',async()=>{
 const before=await page.$eval('#cms-item-1-title',e=>e.value);
 const buttons=await page.$$('.cms-items fieldset:first-child button');assert.equal(await buttons[0].evaluate(e=>e.disabled),true);
 await buttons[1].click();assert.equal(await page.$eval('#cms-item-0-title',e=>e.value),before);
 await button('Guardar borrador');await status('Borrador guardado');await openPolicy('privacy');
 assert.notEqual(await publicPage.$eval('article h2',e=>e.textContent),before);
 await button('Publicar versión guardada');await status('Versión publicada');await openPolicy('privacy');
 assert.equal(await publicPage.$eval('article h2',e=>e.textContent),before);
 await publicPage.$eval('aside ol a',e=>e.click());assert.equal(new URL(publicPage.url()).hash,'#policy-section-1');
 const top=await publicPage.$eval('#policy-section-1',e=>e.getBoundingClientRect().top);assert.ok(top>=0&&top<=400,`Anchor visible below header: ${top}`);
});
test('POLICY-03 stale edits survive a conflict and reload recovers',async()=>{
 await setTitle('Conservar cambios QA');
 const code=await page.evaluate(async()=>{const r=await fetch('/api/staff/content?locale=es').then(r=>r.json()),row=r.data.items.find(i=>i.key==='privacy');return fetch('/api/staff/content/privacy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locale:'es',revision:row.revision,operation:'save',requestId:crypto.randomUUID(),data:{title:'Otra revisión QA'}})}).then(r=>r.status);});assert.equal(code,200);
 await button('Guardar borrador');await status('Otra persona');assert.equal(await page.$eval('#cms-title',e=>e.value),'Conservar cambios QA');
 page.once('dialog',d=>d.accept());await button('Recargar versión guardada');await page.waitForFunction(()=>document.querySelector('#cms-title')?.value==='Otra revisión QA');
 await button('Retirar publicación');await status('Publicación retirada');await openPolicy('privacy');assert.equal(await publicPage.$eval('[data-policy-page]',e=>e.dataset.policyReady),'false');assert.ok(!(await publicPage.$eval('main',e=>e.textContent)).includes('Otra revisión QA'));
});
test('POLICY-04 both policies and languages publish; readable at four sizes, safe text, links and metadata',async()=>{
 for(const lang of ['es','en'])for(const key of ['privacy','terms']){
  await choose(key,lang);await button('Guardar borrador');await status('Borrador guardado');await button('Publicar versión guardada');await status('Versión publicada');
  await openPolicy(key,lang);assert.equal(await publicPage.$eval('[data-policy-page]',e=>e.dataset.policyReady),'true');
  assert.ok(await publicPage.$eval('meta[name=description]',e=>e.content.length>40));
  assert.equal(await publicPage.$eval('link[rel=canonical]',e=>new URL(e.href).pathname),`/${lang}/${routes[lang][key]}`);
  assert.equal(await publicPage.$$eval('link[rel=alternate][hreflang]',e=>e.length),2);
  assert.ok(await publicPage.$(`footer a[href="/${lang}/${routes[lang][key]}"]`));
  for(const width of [320,390,768,1440]){await publicPage.setViewport({width,height:900});assert.ok(await publicPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang}/${key}/${width}`);assert.ok(await publicPage.$eval('h1',e=>e.getBoundingClientRect().height>20));}
 }
 await choose('terms','en');await page.$eval('#cms-item-0-text',e=>{e.focus();});await page.click('#cms-item-0-text',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#cms-item-0-text','<script>window.policyInjected=true</script>');
 await button('Guardar borrador');await status('Borrador guardado');await button('Publicar versión guardada');await status('Versión publicada');await openPolicy('terms','en');assert.equal(await publicPage.evaluate(()=>window.policyInjected),undefined);assert.match(await publicPage.$eval('article',e=>e.textContent),/<script>/);
 assert.equal((await fetch(base+'/api/staff/content?locale=es')).status,401);
});
