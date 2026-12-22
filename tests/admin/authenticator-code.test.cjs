const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Six MFA boxes: typing, paste/autofill, deletion, keyboard, validation, retries, backup switch and responsive ES/EN',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const out=path.resolve(__dirname,'../../../../tmp/admin-otp-boxes');await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en'])for(const width of [320,390,1440]){
  const page=await browser.newPage(),errors=[],sent=[];let verified=false;page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:950});
  await page.setRequestInterception(true);page.on('request',r=>{
   if(!r.url().includes('/api/staff/'))return r.continue();const route=new URL(r.url()).pathname;
   let status=200,body={};
   if(route.endsWith('/session')){status=verified?200:401;body=verified?{data:{name:'Synthetic MFA test',role:'viewer',capabilities:[]}}:{error:{code:'UNAUTHORIZED'}};}
   else if(route.endsWith('/sign-in/email'))body={twoFactorRedirect:true};
   else if(route.endsWith('/verify-totp')||route.endsWith('/verify-backup-code')){sent.push({route,body:JSON.parse(r.postData())});if(route.endsWith('/verify-totp')&&sent.filter(s=>s.route.endsWith('/verify-totp')).length===1){status=503;body={error:{code:'STAFF_REQUEST_FAILED'}};}else if(route.endsWith('/verify-backup-code')){status=401;body={error:{code:'INVALID_CODE'}};}else verified=true;}
   return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});await page.type('#staff-email','synthetic@example.invalid');await page.type('#staff-password','synthetic-password');await page.click('button[type=submit]');await page.waitForSelector('[data-authenticator-code]');
  const values=()=>page.$$eval('[data-authenticator-code] input',es=>es.map(e=>e.value));
  assert.equal((await values()).length,6);await page.type('#staff-code','01x23');assert.deepEqual(await values(),['0','1','2','3','','']);assert.equal(await page.$eval(':focus',e=>e.id),'staff-code-4');
  await page.keyboard.press('Enter');assert.equal(sent.length,0);
  await page.type('#staff-code-4','45');assert.deepEqual(await values(),['0','1','2','3','4','5']);await page.focus('#staff-code-2');await page.keyboard.press('Delete');assert.deepEqual(await values(),['0','1','','3','4','5']);await page.keyboard.press('Enter');assert.equal(sent.length,0);await page.type('#staff-code-2','2');
  await page.focus('#staff-code-3');await page.keyboard.press('Backspace');await page.keyboard.press('Backspace');assert.equal(await page.$eval(':focus',e=>e.id),'staff-code-2');assert.deepEqual(await values(),['0','1','','','4','5']);
  await page.keyboard.press('ArrowLeft');assert.equal(await page.$eval(':focus',e=>e.id),'staff-code-1');await page.keyboard.press('ArrowRight');assert.equal(await page.$eval(':focus',e=>e.id),'staff-code-2');
  await page.$eval('#staff-code',e=>{const data=new DataTransfer();data.setData('text','012 345');e.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:data}));});assert.deepEqual(await values(),['0','1','2','3','4','5']);
  await page.$eval('#staff-code',e=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(e,'098765');e.dispatchEvent(new Event('input',{bubbles:true}));});assert.deepEqual(await values(),['0','9','8','7','6','5']);
  const switchMode=()=>page.evaluate(()=>document.querySelector('main button.admin-text-button').click());await switchMode();assert.equal(await page.$('[data-authenticator-code]'),null);await page.type('#staff-code','backup-AbC123');await page.click('button[type=submit]');await page.waitForFunction(()=>!!document.querySelector('[role=alert]'));assert.equal(sent[0].body.code,'backup-AbC123');assert.ok(sent[0].route.endsWith('/verify-backup-code'));
  await switchMode();assert.deepEqual(await values(),['','','','','','']);await page.type('#staff-code','012345');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const boxes=await page.$$eval('[data-authenticator-code] input',es=>es.map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,label:e.getAttribute('aria-label')})));assert.ok(boxes.every(b=>b.width>=28&&b.height>=44&&b.label));
  if(width!==320){await page.evaluate(()=>document.activeElement?.blur());await page.screenshot({path:path.join(out,`factor-${locale}-${width}.png`),fullPage:true});}
  await page.click('button[type=submit]');await page.waitForFunction(()=>document.querySelector('[role=alert]')?.textContent.includes(document.documentElement.lang==='es'?'servicio':'service'));assert.deepEqual(await values(),['0','1','2','3','4','5']);assert.equal(sent[1].body.code,'012345');
  await page.click('button[type=submit]');await page.waitForSelector('.workspace-home');assert.equal(sent[2].body.code,'012345');assert.equal(sent.length,3);assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await browser.close();}
});
