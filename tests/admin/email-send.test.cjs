const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core'),catalog=require('../../../artisanobites_wp_backend/src/email/definitions.json');
test('Admin email test: recipient validation, sender-domain error, intentional new attempt, uncertain retry UUID and responsive ES/EN',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [1440,390]){
  const page=await browser.newPage(),commands=[];await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',async r=>{
   const u=new URL(r.url());if(!u.pathname.startsWith('/api/staff/'))return r.continue();
   if(u.pathname.endsWith('/test')){commands.push(JSON.parse(r.postData()));if(commands.length===2)return r.abort('failed');return r.respond({status:commands.length===1?422:200,contentType:'application/json',body:JSON.stringify(commands.length===1?{error:{code:'EMAIL_SENDER_UNVERIFIED'}}:{data:{accepted:true}})});}
   const language=u.searchParams.get('locale')||locale,data=u.pathname.endsWith('/session')?{name:'Mail test QA',role:'administrator',capabilities:[{action:'content.read',locales:['es','en']},{action:'content.edit',locales:['es','en']},{action:'content.publish',locales:['es','en']}]}:{definitions:catalog.events.map(({defaults,...e})=>e),samples:catalog.samples,items:catalog.events.map(e=>({key:e.key,revision:1,values:e.defaults[language],published:true,access:{canEdit:true,editableFields:['*'],canPublish:true}}))};
   return r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  await page.evaluate(label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label).click(),locale==='es'?'Correos':'Emails');
  await page.waitForSelector('#email-event');await page.select('#email-event','order-confirmed');await page.waitForSelector('#email-test-to');
  await page.type('#email-test-to','invalid');await page.$eval('[data-email-test] form',e=>e.requestSubmit());assert.equal(commands.length,0);
  await page.click('#email-test-to',{clickCount:3});await page.keyboard.press('Backspace');await page.type('#email-test-to','recipient@example.invalid');
  await page.$eval('[data-email-test] form',e=>{e.requestSubmit();e.requestSubmit();});await page.waitForFunction(()=>document.querySelector('[data-email-test] [role=status]')?.textContent.includes('RESEND_FROM_EMAIL'));assert.equal(commands.length,1);
  await page.$eval('[data-email-test] form',e=>e.requestSubmit());await page.waitForFunction(()=>document.querySelector('[data-email-test] [role=status]')?.textContent.includes('duplic'));assert.equal(commands.length,2);assert.notEqual(commands[0].requestId,commands[1].requestId);
  await page.$eval('[data-email-test] form',e=>e.requestSubmit());await page.waitForFunction(()=>/Resend (aceptó|accepted)/.test(document.querySelector('[data-email-test] [role=status]')?.textContent||''));assert.equal(commands.length,3);assert.deepEqual(commands[1],commands[2]);assert.equal(commands[2].locale,locale);
  if(width===1440)assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('#email-test-to').getBoundingClientRect().bottom-document.querySelector('[data-email-test] button[type=submit]').getBoundingClientRect().bottom)<2),'Recipient input and action are aligned');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.$eval('[data-email-test]',e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/email-test-admin-${locale}-${width}.png`)});await page.close();
 }}finally{await browser.close();}
});
