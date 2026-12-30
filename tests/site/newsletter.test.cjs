const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');
const out=path.resolve('../../tmp/newsletter_2026-12-05');

for(const [locale,width] of [['es',1440],['en',390]])test(`NEWSLETTER ${locale}: validation, consent and server failure preserve inputs for retry at ${width}px`,async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  await fs.mkdir(out,{recursive:true});
  const page=await browser.newPage();await page.setViewport({width,height:1000});
  await page.setRequestInterception(true);page.on('request',r=>{
   if(r.url().startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js'))return r.respond({status:200,contentType:'application/javascript',body:"window.widgets={};window.turnstile={render:(el,options)=>{const id=crypto.randomUUID();widgets[id]=options;return id;},reset:()=>{},remove:id=>delete widgets[id],execute:id=>{const options=widgets[id];window.lastNewsletterAction=options.action;options.callback((options.action==='newsletter'?'newsletter:':'')+(window.captchaPrefix||'good')+':'+crypto.randomUUID());}};"});
   if(new URL(r.url()).pathname==='/api/newsletter')return r.respond({status:503,contentType:'application/json',body:JSON.stringify({code:'NEWSLETTER_UNAVAILABLE'})});
   return r.continue();
  });
  await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});
  if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  await page.$eval('.footer-newsletter',e=>e.scrollIntoView());
  const initial=await page.evaluate(()=>scrollY);
  await page.click('.newsletter-fields button');
  assert.equal(await page.$eval('#newsletter-email',e=>e===document.activeElement),true);
  assert.equal(await page.$eval('#newsletter-email',e=>e.getAttribute('aria-invalid')),'true');
  assert.ok(await page.$('#newsletter-consent-error'));
  await page.type('#newsletter-email','invalid');await page.click('.newsletter-fields button');
  assert.ok(await page.$('#newsletter-email-error'));
  await page.$eval('#newsletter-email',e=>e.value='');await page.type('#newsletter-email','reader@example.com');
  await page.click('.newsletter-fields button');
  assert.equal(await page.$('#newsletter-email-error'),null);
  assert.equal(await page.$eval('#newsletter-consent',e=>e===document.activeElement),true);
  await page.click('#newsletter-consent');
  const requests=[];page.on('request',r=>{if(r.method()==='POST')requests.push(r.url());});
  await page.click('.newsletter-fields button');
  await page.waitForFunction(()=>document.querySelector('.newsletter-status').textContent.length>0&&document.querySelector('.newsletter-form').getAttribute('aria-busy')==='false');
  const status=await page.$eval('.newsletter-status',e=>e.textContent);
  assert.match(status,locale==='es'?/No pudimos completar/:/could not complete/);
  assert.equal(await page.$eval('#newsletter-email',e=>e.value),'reader@example.com');
  await page.click('.newsletter-fields button');await page.waitForFunction(()=>document.querySelector('.newsletter-status').textContent.length>0&&document.querySelector('.newsletter-form').getAttribute('aria-busy')==='false');assert.equal(await page.$eval('.newsletter-status',e=>e.textContent),status);
  assert.equal(requests.filter(url=>new URL(url).pathname==='/api/newsletter').length,2); // The failing dependency is intercepted; no real subscriber is created.
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.$eval('.newsletter-privacy',e=>new URL(e.href).pathname),locale==='es'?'/es/privacidad':'/en/privacy');
  assert.ok(initial>0);
  await page.screenshot({path:path.join(out,`footer-${locale}.png`)});
 }finally{await browser.close();}
});
