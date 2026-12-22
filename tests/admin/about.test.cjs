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
before(async()=>{const fixture=JSON.parse(await fs.readFile(path.resolve('../../tmp/backend/cms-browser-fixture.json'),'utf8'));assert.equal(fixture.purpose,'Isolated browser-test identity only');browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();publicPage=await browser.newPage();await page.bringToFront();page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:1000});await page.goto(base+'/admin',{waitUntil:'networkidle0'});await page.waitForSelector('#staff-email');await page.type('#staff-email',fixture.email);await page.type('#staff-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('#enroll-password');await page.type('#enroll-password',fixture.password);await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-setup-key');await page.type('#staff-code',totp(await page.$eval('.admin-setup-key',e=>e.textContent)));await page.$eval('button[type=submit]',e=>e.click());await page.waitForSelector('.admin-backup-list');await page.$eval('main button',e=>e.click());await page.waitForSelector('.workspace-home');await button('Contenido de la web');await page.waitForSelector('#cms-title, #cms-text');},{timeout:60000});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});

test('ABOUT-ADMIN-01 five named slots, safe publication and independent languages',async()=>{
 await page.select('#cms-section','about');await page.waitForSelector('[data-about-editor-help]');
 assert.equal(await page.$$eval('.cms-items fieldset',es=>es.length),5);
 assert.match(await page.$eval('.cms-items fieldset:nth-child(4) legend',e=>e.textContent),/Personas y fotos/);
 assert.equal(await page.$eval('#cms-item-3-text',e=>e.value),'');
 assert.equal(await page.$$eval('.cms-items>button',es=>es[0].disabled),true);
 await button('Guardar borrador');await status('Borrador guardado');await button('Publicar versión guardada');await status('Versión publicada');
 await publicPage.goto(base+'/es/nosotros',{waitUntil:'networkidle0'});assert.deepEqual(await publicPage.$$eval('[data-about-section]',es=>es.map(e=>e.dataset.aboutSection)),['story','tradition','journey','ingredients']);
 await page.type('#cms-item-3-text','Equipo ficticio para prueba editorial aislada.');await button('Guardar borrador');await status('Borrador guardado');
 await publicPage.reload({waitUntil:'networkidle0'});assert.equal(await publicPage.$('#about-people'),null);
 await button('Publicar versión guardada');await status('Versión publicada');await publicPage.reload({waitUntil:'networkidle0'});assert.ok(await publicPage.$('#about-people'));
 await publicPage.goto(base+'/en/about',{waitUntil:'networkidle0'});assert.equal(await publicPage.$('#about-people'),null);
});
test('ABOUT-ADMIN-02 clear people preserves ingredient position; changes require publication',async()=>{
 const ingredient=await page.$eval('#cms-item-4-title',e=>e.value);
 await page.$eval('.cms-items fieldset:nth-child(4) button',e=>e.click());
 assert.equal(await page.$$eval('.cms-items fieldset',es=>es.length),5);assert.equal(await page.$eval('#cms-item-4-title',e=>e.value),ingredient);assert.equal(await page.$eval('#cms-item-3-text',e=>e.value),'');
 await button('Guardar borrador');await status('Borrador guardado');await button('Publicar versión guardada');await status('Versión publicada');
 await publicPage.goto(base+'/es/nosotros',{waitUntil:'networkidle0'});assert.equal(await publicPage.$('#about-people'),null);assert.equal(await publicPage.$eval('#about-ingredients h2',e=>e.textContent),ingredient);
});
