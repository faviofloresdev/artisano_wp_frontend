const {before,after,test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const path=require('node:path');const{createHmac}=require('node:crypto');const puppeteer=require('puppeteer-core');
let browser,page,fixture,backupCode;const errors=[];const base=process.env.ADMIN_TEST_BASE_URL||'http://127.0.0.1:3001';const out=path.resolve('../../tmp/admin_acceso_2026-12-02');
function totp(secret){let bits='';for(const c of secret.replace(/=+$/,''))bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');const key=Buffer.from(bits.match(/.{8}/g).map(x=>parseInt(x,2)));const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=createHmac('sha1',key).update(counter).digest();return ((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).toString().padStart(6,'0');}
async function submit(){await page.click('button[type=submit]');}
async function openCategories(){await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar button')].find(e=>/Categor|Categories/.test(e.textContent)).click());}
async function text(){return page.$eval('main',e=>e.textContent);}
before(async()=>{fixture=JSON.parse(await fs.readFile(path.resolve('../../tmp/backend/staff-browser-fixture.json'),'utf8'));assert.equal(fixture.purpose,'Isolated browser-test identity only');await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:900});});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});
test('ADMIN-UI-01 anonymous sign-in screen and business denial, with noindex',async()=>{
 const response=await page.goto(base+'/admin',{waitUntil:'networkidle0'});assert.equal(response.status(),200);await page.waitForSelector('#staff-email');assert.equal(await page.$$eval('.admin-category-list',a=>a.length),0);
 const denied=await fetch(base+'/api/staff/categories?locale=es');assert.equal(denied.status,401);assert.equal(denied.headers.get('cache-control'),'no-store');assert.match(await page.$eval('meta[name=robots]',e=>e.content),/noindex/);await page.screenshot({path:path.join(out,'admin-login-desktop.png')});
});
test('ADMIN-UI-02 empty fields do not submit; BFF blocks foreign origin and public sign-up',async()=>{
 let requests=0;const listener=r=>{if(r.url().includes('/api/staff/auth/sign-in'))requests++;};page.on('request',listener);await submit();assert.equal(requests,0);page.off('request',listener);
 assert.equal((await fetch(base+'/api/staff/auth/sign-in/email',{method:'POST',headers:{Origin:'https://foreign.invalid','Content-Type':'application/json'},body:'{}'})).status,403);
 assert.equal((await fetch(base+'/api/staff/auth/sign-up/email',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{}'})).status,404);
});
test('ADMIN-UI-03 wrong password shows error, preserves email and reveals no data',async()=>{
 await page.type('#staff-email',fixture.email);await page.type('#staff-password','wrong-password-for-browser');await submit();await page.waitForSelector('[role=alert]');assert.match(await text(),/Revisa tus credenciales/);assert.equal(await page.$eval('#staff-email',e=>e.value),fixture.email);assert.equal(await page.$$eval('.admin-category-list',a=>a.length),0);
});
test('ADMIN-UI-04 real password, TOTP setup and backup acknowledgement unlock only assigned category',async()=>{
 await page.click('#staff-password',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#staff-password',fixture.password);await submit();await page.waitForSelector('#enroll-password');
 assert.equal(await page.evaluate(async()=>fetch('/api/staff/categories?locale=es').then(r=>r.status)),403);
 await page.type('#enroll-password',fixture.password);await submit();await page.waitForSelector('.admin-setup-key');const secret=await page.$eval('.admin-setup-key',e=>e.textContent);await page.type('#staff-code',totp(secret));await submit();await page.waitForSelector('.admin-backup-list');backupCode=await page.$eval('.admin-backup-list code',e=>e.textContent);
 await page.click('main button');await page.waitForSelector('.workspace-home');await openCategories();await page.waitForSelector('.workspace-table');assert.ok((await text()).includes(fixture.categoryCode));assert.equal(await page.$$eval('.workspace-table tbody tr',e=>e.length),1);
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.ok(!(await page.evaluate(()=>document.cookie)).includes('session_token'));assert.equal(await page.$$eval('.admin-setup-key,.admin-backup-list',e=>e.length),0);await page.screenshot({path:path.join(out,'admin-categorias-lectura.png')});
});
test('ADMIN-UI-05 ungranted English locale clears data; Spanish reload recovers',async()=>{
 await page.select('#content-locale','en');await page.waitForFunction(()=>!document.querySelector('.workspace-table'));assert.match(await text(),/no está habilitado/);await page.select('#content-locale','es');await page.waitForSelector('.workspace-table');assert.ok((await text()).includes(fixture.categoryCode));
});
test('ADMIN-UI-06 logout, fresh MFA challenge, backup recovery and mobile layout',async()=>{
 await page.click('header button');await page.waitForSelector('#staff-email');await page.click('#staff-email',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#staff-email',fixture.email);await page.type('#staff-password',fixture.password);await submit();await page.waitForSelector('#staff-code');assert.equal(await page.$$eval('.admin-category-list',a=>a.length),0);
 await page.click('.admin-text-button');await page.type('#staff-code',backupCode);await submit();await page.waitForSelector('.workspace-home');await openCategories();await page.waitForSelector('.workspace-table');await page.setViewport({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(out,'admin-categorias-mobile.png')});
});
test('ADMIN-UI-07 reload preserves cookie session and English text without browser-stored factors',async()=>{
 await page.goto(base+'/admin?lang=en',{waitUntil:'networkidle0'});await page.waitForSelector('.workspace-home');await openCategories();await page.waitForSelector('.admin-category-list');assert.match(await text(),/Categories/);assert.equal(await page.$eval('html',el=>el.lang),'en');assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
});
