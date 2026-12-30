const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),puppeteer=require('puppeteer-core');
test('Published privacy, terms, shipping, cookie notice and catering are current and readable ES/EN',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),errors=[];await page.setViewport({width,height:1000});page.on('pageerror',e=>errors.push(e.message));
  const routes={privacy:locale==='es'?'privacidad':'privacy',terms:locale==='es'?'terminos-y-condiciones':'terms',shipping:locale==='es'?'preguntas-frecuentes':'faq'};
  for(const[key,slug]of Object.entries(routes)){
   const response=await page.goto('http://127.0.0.1:3000/'+locale+'/'+slug,{waitUntil:'networkidle0'});assert.equal(response.status(),200);
   if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
   const text=await page.$eval('main',e=>e.textContent);assert.doesNotMatch(text,/reCAPTCHA|BORRADOR|DRAFT|not yet enabled for commercial|no confirma altas|razón social pendiente/i);assert.match(text,/29.*2026|2026.*29/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,locale+'/'+key+' overflow');
   if(key==='privacy'){
    for(const host of ['stripe.com','www.cloudflare.com','resend.com','policies.google.com','privacycenter.instagram.com'])assert.ok(await page.$eval('article',(e,host)=>[...e.querySelectorAll('a')].some(a=>new URL(a.href).hostname===host),host));
    assert.match(text,/Turnstile/);assert.match(text,/MFA|multifactor/);assert.match(text,/Newsletter|newsletter/);
    await page.screenshot({path:path.resolve('../../tmp/legal-privacy-'+locale+'-'+width+'.png'),fullPage:true});
    await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>/Preferencias de cookies|Cookie preferences/.test(e.textContent)).click());await page.waitForSelector('[data-cookie-dialog][open]');assert.match(await page.$eval('[data-cookie-dialog]',e=>e.textContent),/Turnstile/);assert.doesNotMatch(await page.$eval('[data-cookie-dialog]',e=>e.textContent),/reCAPTCHA/);await page.keyboard.press('Escape');
   }
   if(key==='terms')assert.match(text,/Catering|catering/);
   if(key==='shipping')assert.match(text,/Reembolsos|Refunds/);
  }
  await page.goto('http://127.0.0.1:3000/'+locale+'/catering',{waitUntil:'networkidle0'});assert.ok(await page.$('#catering-event-help a'));assert.match(await page.$eval('#catering-event-help',e=>e.textContent),/no reserva|does not reserve/);assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
