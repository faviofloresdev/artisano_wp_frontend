const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');

test('Home advances automatically every fifteen seconds and pointer controls do not stop rotation',{timeout:70000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage(),errors=[],messages=[],failed=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>messages.push(message.text()));
  page.on('requestfailed',request=>failed.push({url:request.url(),error:request.failure()}));
  await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle0'});
  await page.waitForSelector('.home-product-grid [data-card-reveal=true]',{timeout:15000});
  if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  const active=()=>page.$eval('.hero-carousel-panel[aria-hidden=false]',e=>e.getAttribute('aria-label'));
  assert.equal(await page.$$eval('.hero-carousel-panel',e=>e.length),3);
  const first=await active();
  try{await page.waitForFunction(previous=>document.querySelector('.hero-carousel-panel[aria-hidden=false]')?.getAttribute('aria-label')!==previous,{timeout:19000},first);}
  catch(error){throw new Error(JSON.stringify({errors,messages,failed,diagnostics:await page.evaluate(()=>({hidden:document.hidden,focus:document.activeElement?.outerHTML.slice(0,300),reveals:document.querySelectorAll('[data-card-reveal]').length,recaptcha:document.querySelector('[data-recaptcha-presence]')?.outerHTML,reactKeys:Object.keys(document.querySelector('.hero-carousel')).filter(k=>k.startsWith('__react')),globals:Object.keys(window).filter(k=>/next|TURBO|webpack/.test(k)),scripts:[...document.scripts].map(s=>({src:s.src,type:s.type}))}))}),{cause:error});}
  const second=await active();assert.notEqual(second,first);
  await page.click('.hero-carousel-arrow--next');
  const manual=await active();assert.notEqual(manual,second);
  await page.waitForFunction(previous=>document.querySelector('.hero-carousel-panel[aria-hidden=false]')?.getAttribute('aria-label')!==previous,{timeout:19000},manual);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
