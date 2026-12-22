const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');

test('SOCIAL: Instagram uses public post links without loading third parties before consent',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{const page=await browser.newPage(),requests=[];page.on('request',r=>{if(new URL(r.url()).hostname.endsWith('instagram.com'))requests.push(r.url());});
  for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/'+locale,{waitUntil:'networkidle0'});await page.waitForSelector('[data-instagram-posts]');
   const cms=await(await fetch('http://127.0.0.1:18338/api/v1/content?locale='+locale)).json();const expected=new Set(cms.data['home-instagram'].items.map(i=>i.url)).size;assert.equal(await page.$$eval('#instagram img, #instagram iframe',es=>es.length),0);assert.equal(await page.$$eval('#instagram [data-instagram-post]',es=>es.length),expected);assert.ok(await page.$$eval('[data-instagram-post] a',es=>es.length)>0);
   await page.$eval('#instagram',e=>e.scrollIntoView());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('SOCIAL-PUBLIC: ordinary configuration never renders invented sample testimonials',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();
  for(const locale of ['es','en']){
   await page.goto(`http://127.0.0.1:3001/${locale}`,{waitUntil:'networkidle0'});
   assert.equal(await page.$$eval('#reviews [data-review-example], #reviews blockquote',es=>es.length),0);
   assert.doesNotMatch(await page.$eval('#reviews',e=>e.textContent),/Cliente de ejemplo|Sample customer|Las arepas de queso se volvieron/);
   assert.ok(await page.$('#reviews a[href="https://www.instagram.com/artisano.bites/"]'));
  }
 }finally{await browser.close();}
});
