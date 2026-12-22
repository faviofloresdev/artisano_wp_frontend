const{before,after,test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const base='http://127.0.0.1:3000',sim='http://127.0.0.1:4350',out=path.resolve('../../tmp/contact_2026-12-06');let browser,blockCaptcha=false;const errors=[];
async function mock(member,action,body={}){const r=await fetch(`${sim}/${member}/__test/${action}`,{method:action==='state'?'GET':'POST',headers:{'Content-Type':'application/json'},...(action==='state'?{}:{body:JSON.stringify(body)})});assert.equal(r.status,200);return r.json();}
async function page(locale='es',width=1440){const p=await browser.newPage();await p.setViewport({width,height:1000});p.on('pageerror',e=>errors.push(e.message));await p.setRequestInterception(true);p.on('request',async r=>{
 if(r.url().startsWith('https://www.google.com/recaptcha/api.js?'))return blockCaptcha?r.abort('failed'):r.respond({contentType:'application/javascript',body:`window.grecaptcha={ready:fn=>fn(),execute:async()=>((window.captchaPrefix||'good')+':'+crypto.randomUUID())};`});
 if(r.url().startsWith('https://maps.googleapis.com/maps/api/js?'))return r.respond({contentType:'application/javascript',body:`window.mapFeatures=[];class MapView{constructor(host){host.textContent='Google Maps SDK simulation';this.data={forEach:f=>window.mapFeatures.slice().forEach(f),remove:f=>window.mapFeatures=window.mapFeatures.filter(v=>v!==f),addGeoJson:v=>window.mapFeatures=v.features.map(f=>({getId:()=>f.id})),setStyle(){},addListener(){return{remove(){}}}};}setCenter(){}setZoom(){}fitBounds(){}}window.google={maps:{importLibrary:async()=>({Map:MapView})}};window.artisanoMapsReady();`});
 return r.continue();});await p.goto(`${base}/${locale}/${locale==='es'?'contacto':'contact'}`,{waitUntil:'networkidle0'});return p;}
async function fill(p){const values={name:'Fictitious visitor',email:randomUUID()+'@example.invalid',subject:'Synthetic inquiry',message:'A fictitious contact message for automated testing.'};for(const[k,v]of Object.entries(values))await p.type('#'+k,v);await p.click('input[name=consent]');return values;}
async function submit(p){await p.$eval('.contact-form',e=>e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));}
const status=(p,text)=>p.waitForFunction(text=>document.querySelector('.contact-form [role=status]')?.textContent.includes(text),{},text);
before(async()=>{await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});});after(async()=>{await browser?.close();assert.deepEqual(errors,[]);});

test('CONTACT-UI-01 CMS content, colorful layout, retail directory CTA, ES/EN responsive and accessible fields',async()=>{
 for(const locale of ['es','en'])for(const width of [320,390,768,1440]){const p=await page(locale,width);try{
  assert.equal(await p.$$eval('main h1',es=>es.length),1);assert.ok((await p.$eval('main h1',e=>e.textContent)).includes(locale==='es'?'Hablemos':'talk'));assert.equal(await p.$$eval('[data-contact-store]',es=>es.length),0);assert.ok(await p.$('a[href="https://www.instagram.com/artisano.bites/"]'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await p.$$eval('[aria-labelledby="contact-locations-title"] a',es=>es.length),1);assert.equal(await p.$$eval('[aria-labelledby="contact-locations-title"] button',es=>es.length),0);

  assert.equal(await p.$$eval('main [data-from] svg',es=>es.length),3);
  assert.ok((await p.$eval('meta[name=description]',e=>e.content)).length>25);assert.ok((await p.$eval('link[rel=canonical]',e=>e.href)).endsWith(locale==='es'?'/es/contacto':'/en/contact'));assert.ok((await p.$eval('meta[name=robots]',e=>e.content)).includes('noindex'));
  if(width===390||width===1440){await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await p.screenshot({path:path.join(out,`contacto-${locale}-${width}-sdk-simulado.png`),fullPage:true});}
 }finally{await p.close();}}
});
test('CONTACT-UI-02 invalid fields and missing consent never call providers; honeypot is out of keyboard navigation',async()=>{
 await mock('resend','reset');await mock('recaptcha','reset');const p=await page();try{await submit(p);assert.equal(await p.$$eval('.field-error',es=>es.length),5);assert.equal(await p.evaluate(()=>document.activeElement.id),'name');assert.equal((await mock('resend','state')).calls,0);assert.equal(await p.$eval('#contact-company',e=>e.tabIndex),-1);}finally{await p.close();}
});
test('CONTACT-UI-03 double submit accepted once; success clears the form and no private key reaches browser storage',async()=>{
 await mock('resend','reset',{mode:'slow'});await mock('recaptcha','reset');const p=await page('en',390);try{await fill(p);let writes=0;p.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/contact')){writes++;assert.ok(!r.headers()['x-contact-key']);}});await p.$eval('.contact-form',e=>{e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});await status(p,'sent to our team');assert.equal(writes,1);assert.equal((await mock('resend','state')).deliveries,1);assert.equal(await p.$eval('#message',e=>e.value),'');assert.equal(await p.evaluate(()=>localStorage.length),0);}finally{await p.close();}
});
test('CONTACT-UI-04 verification failure and blocked SDK preserve content; a fresh token and loader retry recover',async()=>{
 await mock('resend','reset');await mock('recaptcha','reset');const p=await page();try{const values=await fill(p);blockCaptcha=true;await submit(p);await status(p,'verificar');assert.equal(await p.$eval('#email',e=>e.value),values.email);assert.equal((await mock('resend','state')).deliveries,0);blockCaptcha=false;await p.evaluate(()=>window.captchaPrefix='low');await submit(p);await status(p,'verificar');assert.equal((await mock('resend','state')).deliveries,0);await p.evaluate(()=>window.captchaPrefix='good');await submit(p);await status(p,'enviada a nuestro equipo');assert.equal((await mock('resend','state')).deliveries,1);}finally{blockCaptcha=false;await p.close();}
});
test('CONTACT-UI-05 malformed provider success preserves fields and same-key retry sends once',async()=>{
 await mock('resend','reset',{mode:'malformed'});await mock('recaptcha','reset');const p=await page('en');try{const values=await fill(p),keys=[];p.on('request',r=>{if(r.url().endsWith('/api/contact')&&r.method()==='POST')keys.push(r.headers()['idempotency-key']);});await submit(p);await status(p,'could not send');assert.equal(await p.$eval('#message',e=>e.value),values.message);await mock('resend','mode',{mode:'normal'});await new Promise(r=>setTimeout(r,2100));await submit(p);await status(p,'sent to our team');assert.equal(keys[0],keys[1]);assert.equal((await mock('recaptcha','state')).calls,1);assert.equal((await mock('resend','state')).deliveries,1);}finally{await p.close();}
});
test('CONTACT-UI-06 lost BFF response retries the same committed message without duplicate email',async()=>{
 await mock('resend','reset');await mock('recaptcha','reset');const p=await page();try{await fill(p);let dropped=false;const keys=[];p.removeAllListeners('request');p.on('request',async r=>{
  if(r.url().startsWith('https://www.google.com/recaptcha/api.js?'))return r.respond({contentType:'application/javascript',body:`window.grecaptcha={ready:fn=>fn(),execute:async()=>('good:'+crypto.randomUUID())};`});
  if(r.method()==='POST'&&r.url().endsWith('/api/contact')){keys.push(r.headers()['idempotency-key']);if(!dropped){dropped=true;const result=await fetch(r.url(),{method:'POST',headers:{'Content-Type':'application/json',Origin:base,'Idempotency-Key':r.headers()['idempotency-key']},body:r.postData()});assert.equal(result.status,200);return r.abort('failed');}}
  return r.continue();});await submit(p);await status(p,'No pudimos enviar');await submit(p);await status(p,'enviada a nuestro equipo');assert.equal(keys[0],keys[1]);assert.equal((await mock('resend','state')).deliveries,1);
 }finally{await p.close();}
});
test('CONTACT-UI-07 BFF rejects foreign origins, missing key, non-JSON and oversized requests',async()=>{
 assert.equal((await fetch(base+'/api/contact',{method:'POST',headers:{Origin:'https://foreign.invalid'}})).status,403);
 assert.equal((await fetch(base+'/api/contact',{method:'POST',headers:{Origin:base}})).status,415);
 assert.equal((await fetch(base+'/api/contact',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{}'})).status,400);
 assert.equal((await fetch(base+'/api/contact',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','Idempotency-Key':randomUUID()},body:JSON.stringify({extra:'x'.repeat(17000)})})).status,413);
});
