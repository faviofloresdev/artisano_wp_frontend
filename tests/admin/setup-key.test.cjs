const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('Setup key copies only after a click, never submits MFA, and explains clipboard denial in ES/EN',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const synthetic='JBSWY3DPEHPK3PXP';
 try{
  for(const locale of ['es','en']){
   const page=await browser.newPage();let writes=0;
   await page.setViewport({width:390,height:844});
   await page.evaluateOnNewDocument(()=>{
    window.copyCalls=[];window.denyCopy=false;
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{if(window.denyCopy)throw Error('denied');window.copyCalls.push(value);}}});
   });
   await page.setRequestInterception(true);
   page.on('request',async r=>{
    if(!r.url().includes('/api/staff/'))return r.continue();
    if(r.method()==='POST')writes++;
    const path=new URL(r.url()).pathname;
    const body=path.endsWith('/sign-in/email')?{}:path.endsWith('/two-factor/enable')?{totpURI:`otpauth://totp/TEST?secret=${synthetic}`,backupCodes:['synthetic-backup']}:{error:{code:'STAFF_MFA_REQUIRED'}};
    await r.respond({status:path.endsWith('/session')?403:200,contentType:'application/json',body:JSON.stringify(body)});
   });
   await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
   await page.type('#staff-email','synthetic@example.invalid');await page.type('#staff-password','synthetic-password');await page.click('button[type=submit]');
   await page.waitForSelector('#enroll-password');await page.type('#enroll-password','synthetic-password');await page.click('button[type=submit]');await page.waitForSelector('.admin-setup-key');
   assert.equal(await page.evaluate(()=>window.copyCalls.length),0);assert.equal(await page.$$eval('[data-authenticator-code] input',es=>es.length),6);
   const count=writes;
   const button=await page.waitForSelector('main button[type=button]');assert.equal(await button.evaluate(e=>e.textContent),locale==='es'?'Copiar clave':'Copy key');
   await button.click();await page.waitForFunction(()=>window.copyCalls.length===1);
   assert.equal(await page.evaluate(()=>window.copyCalls[0]),synthetic);
   assert.match(await page.$eval('main [role=status]',e=>e.textContent),locale==='es'?/Clave copiada/:/Key copied/);
   assert.equal(writes,count);assert.ok(await page.$('#staff-code'));
   await page.evaluate(()=>{window.denyCopy=true;});await button.click();
   await page.waitForFunction(()=>document.querySelector('main [role=status]').textContent.includes('manual'));
   assert.equal(writes,count);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.close();
  }
 }finally{await browser.close();}
});
