const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core');
test('MFA recovery: slow verification waits, expired challenge returns to sign-in, manual return clears code', {timeout:60000}, async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{for(const locale of ['es','en']){
  const page=await browser.newPage();let delay=locale==='es'?12000:0;
  await page.setRequestInterception(true);page.on('request',async r=>{
   if(!r.url().includes('/api/staff/'))return r.continue();const route=new URL(r.url()).pathname;
   if(route.endsWith('/session'))return r.respond({status:401,contentType:'application/json',body:'{}'});
   if(route.endsWith('/sign-in/email'))return r.respond({status:200,contentType:'application/json',body:'{"twoFactorRedirect":true}'});
   if(route.endsWith('/verify-totp')){await new Promise(resolve=>setTimeout(resolve,delay));return r.respond({status:401,contentType:'application/json',body:'{"code":"INVALID_TWO_FACTOR_COOKIE"}'});}
   return r.respond({status:501,contentType:'application/json',body:'{}'});
  });
  await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
  const login=async()=>{await page.$eval('#staff-email',e=>e.value='');await page.type('#staff-email','synthetic@example.invalid');await page.type('#staff-password','synthetic-password');await page.click('button[type=submit]');await page.waitForSelector('[data-authenticator-code]');};
  await login();await page.type('#staff-code','012345');await page.click('button[type=submit]');
  if(delay){await new Promise(resolve=>setTimeout(resolve,10500));assert.equal(await page.$eval('button[type=submit]',e=>e.disabled),true);assert.ok(await page.$('[data-authenticator-code]'));}
  await page.waitForSelector('#staff-password');assert.match(await page.$eval('[role=alert]',e=>e.textContent),locale==='es'?/verificación anterior/:/previous verification/);assert.equal(await page.$eval('#staff-password',e=>e.value),'');assert.equal(await page.$('[data-authenticator-code]'),null);
  delay=0;await login();await page.type('#staff-code','012345');await page.click('.admin-restart-access');await page.waitForSelector('#staff-password');assert.equal(await page.$eval('#staff-password',e=>e.value),'');assert.equal(await page.$('[data-authenticator-code]'),null);await page.close();
 }}finally{await browser.close();}
});
