const{test}=require('node:test'),assert=require('node:assert/strict'),p=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
test('Home product rows stay centered for 1-7 cards and category filters ES/EN desktop/tablet/mobile',{timeout:90000},async()=>{
 const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),out=path.resolve(__dirname,'../../../../tmp/home-products-centered');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en'])for(const width of [1440,1024,768,390]){
 const page=await b.newPage();await page.setViewport({width,height:1000});await page.goto(`http://127.0.0.1:3000/${locale}`,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.waitForSelector('.home-product-grid article');
 const original=await page.$$eval('.home-product-grid article',es=>es.length);await page.$eval('.home-product-grid',e=>e.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(out,`${locale}-${width}.png`)});
 for(let count=1;count<=7;count++){
  const rows=await page.$eval('.home-product-grid',(grid,count)=>{const card=grid.querySelector('article').cloneNode(true);grid.querySelectorAll('article').forEach(e=>e.remove());for(let i=0;i<count;i++)grid.append(card.cloneNode(true));const rect=grid.getBoundingClientRect(),rows={};for(const e of grid.querySelectorAll('article')){const r=e.getBoundingClientRect();(rows[e.offsetTop]??=[]).push({left:r.left,right:r.right,width:r.width});}return{center:rect.left+rect.width/2,rows:Object.values(rows)};},count);
  const columns=width>1100?4:width>600?2:1;assert.equal(rows.rows.length,Math.ceil(count/columns));for(const row of rows.rows)assert.ok(Math.abs((row[0].left+row.at(-1).right)/2-rows.center)<1,`${locale} ${width} count${count} row not centered`);
 }
 assert.ok(original>0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();
 }
 // Real category navigation consumes CMS records; no fixture data is saved.
 for(const width of [1440,390]){const page=await b.newPage();await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');await page.$eval('.home-category-pills',e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-200,behavior:'instant'}));const initial=await page.evaluate(()=>scrollY);
 for(const category of [2,3,1]){await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click(`.home-category-pills a:nth-child(${category})`)]);assert.equal(await page.evaluate(()=>scrollY),initial);const centered=await page.$eval('.home-product-grid',grid=>{const g=grid.getBoundingClientRect(),rows={};for(const e of grid.querySelectorAll('article')){const r=e.getBoundingClientRect();(rows[e.offsetTop]??=[]).push(r);}return Object.values(rows).every(row=>Math.abs((row[0].left+row.at(-1).right)/2-(g.left+g.width/2))<1);});assert.equal(centered,true);}
 await page.close();}
 }finally{await b.close();}
});
