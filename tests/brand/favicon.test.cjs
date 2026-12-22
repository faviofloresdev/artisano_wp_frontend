const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const base=process.env.BRAND_BASE_URL||'http://127.0.0.1:3000';

test('FAVICON-01 real icon formats, dimensions and metadata work across public, language and admin layouts',async()=>{
 assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
 const response=await fetch(base+'/favicon.ico');assert.equal(response.status,200);
 const ico=Buffer.from(await response.arrayBuffer());
 assert.equal(ico.readUInt16LE(0),0);assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
 assert.deepEqual([0,1,2].map(i=>[ico[6+i*16],ico[7+i*16]]),[[16,16],[32,32],[48,48]]);
 for(const size of [16,32,48]){
  const png=await fetch(`${base}/images/brand/favicons/favicon-${size}.png`);assert.equal(png.status,200);assert.match(png.headers.get('content-type'),/image\/png/);
  const data=Buffer.from(await png.arrayBuffer());assert.equal(data.subarray(1,4).toString(),'PNG');assert.equal(data.readUInt32BE(16),size);assert.equal(data.readUInt32BE(20),size);
 }
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  for(const route of ['/','/es','/en','/admin']){
   await page.goto(base+route,{waitUntil:'networkidle0'});
   assert.equal(await page.$eval('link[rel="icon"][type="image/x-icon"]',e=>new URL(e.href).pathname),'/favicon.ico',route);
   assert.equal(await page.$$eval('link[rel="icon"][type="image/png"]',es=>es.length),3,route);
  }
 }finally{await browser.close();}
});
