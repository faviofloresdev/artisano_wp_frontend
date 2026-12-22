const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const url='https://www.facebook.com/people/Artisano-bites/61590382683501/';
test('Official Facebook and Instagram are published independently in both locales and linked accessibly in the footer',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage(),out=path.resolve('../../tmp/facebook_2026-12-08');await fs.mkdir(out,{recursive:true});await page.setViewport({width:1440,height:1000});
 for(const locale of ['es','en']){
  const cms=await fetch('http://127.0.0.1:1338/api/v1/content?locale='+locale).then(r=>r.json());assert.equal(cms.data.social.items.find(i=>i.title==='facebook').url,url);assert.equal(cms.data.social.items.find(i=>i.title==='instagram').url,'https://www.instagram.com/artisano.bites/');
  await page.goto('http://127.0.0.1:3000/'+locale,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
  const selector='footer a[href="'+url+'"]';assert.equal(await page.$$eval(selector,es=>es.length),1);assert.equal(await page.$eval(selector,e=>e.target),'_blank');assert.match(await page.$eval(selector,e=>e.rel),/noopener/);assert.match(await page.$eval(selector,e=>e.getAttribute('aria-label')),/Facebook/);assert.equal(await page.$$eval(selector+' svg',es=>es.length),1);
  assert.equal(await page.$('.footer-social-pending'),null);await(await page.$('footer')).screenshot({path:path.join(out,`footer-${locale}.png`)});
 }
 }finally{await browser.close();}
});
