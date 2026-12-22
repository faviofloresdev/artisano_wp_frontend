const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const path=require('node:path');
const fs=require('node:fs/promises');
const base=process.env.BRAND_BASE_URL||'http://127.0.0.1:3000';
const out=path.resolve('../../tmp/logo_cuchara_2026-12-04');
let browser,page;const errors=[];
async function check(selector){
 await page.waitForFunction(s=>[...document.querySelectorAll(s)].length>0&&[...document.querySelectorAll(s)].every(e=>e.complete&&e.naturalWidth>0),{},selector);
 const images=await page.$$eval(selector,es=>es.map(e=>{const r=e.getBoundingClientRect();return {src:decodeURIComponent(e.src),width:r.width,height:r.height,alt:e.alt};}));
 for(const i of images){assert.ok(i.src.includes('/images/brand/artisano-logo.png'));assert.ok(Math.abs(i.width-i.height)<1,'full circular mark retains its proportions');assert.match(i.alt,/ARTISANO/);}
}
before(async()=>{assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));await fs.mkdir(out,{recursive:true});browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));});
after(async()=>{if(browser)await browser.close();assert.deepEqual(errors,[]);});
test('BRAND-01 original full logo loads in header, footer, language entry and admin without stretching',async()=>{
 await page.setViewport({width:1440,height:1000});await page.goto(base+'/es',{waitUntil:'networkidle0'});
 await check('.site-header .brand-logo');
 await page.$eval('.site-footer .brand-logo',e=>e.scrollIntoView());await check('.site-footer .brand-logo');
 await page.evaluate(()=>scrollTo(0,0));
 assert.ok(await page.$eval('.header-inner',e=>e.getBoundingClientRect().height)<=120);
 await page.screenshot({path:path.join(out,'logo-desktop.png')});
 await page.goto(base+'/',{waitUntil:'networkidle0'});await check('.language-logo');
 await page.goto(base+'/admin',{waitUntil:'networkidle0'});await check('.admin-logo');
 assert.equal(await page.$$eval('#staff-email',es=>es.length),1);
});
test('BRAND-02 compact mobile logo leaves navigation usable and returns to localized home',async()=>{
 await page.setViewport({width:390,height:844});await page.goto(base+'/en/about',{waitUntil:'networkidle0'});await check('.header-logo');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.ok(await page.$eval('.header-inner',e=>e.getBoundingClientRect().height)<=100);
 await page.click('.menu-toggle');assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'true');
 await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('.site-header a[aria-label="ARTISANO — Home"]')]);
 assert.equal(new URL(page.url()).pathname,'/en');assert.equal(await page.$eval('.menu-toggle',e=>e.getAttribute('aria-expanded')),'false');
 await check('.header-logo');await page.screenshot({path:path.join(out,'logo-mobile.png')});
});
