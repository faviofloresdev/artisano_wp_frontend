const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const base='http://127.0.0.1:3000',routes={es:{faq:'preguntas-frecuentes',shipping:'envios-y-devoluciones'},en:{faq:'faq',shipping:'shipping-and-returns'}};
async function cookie(page){if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');}
async function search(page,value){await page.focus('#faq-search');await page.keyboard.down('Control');await page.keyboard.press('A');await page.keyboard.up('Control');await page.keyboard.press('Backspace');if(value)await page.type('#faq-search',value);}
function contrast(foreground,background){const light=rgb=>rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);const a=light(foreground),b=light(background);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);}
test('FAQ integrates only published general and shipping answers, with bilingual responsive native accordions and metadata',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true}),out=path.resolve('../../tmp/faq_2026-12-08');
 try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(out,{recursive:true});
 for(const locale of ['es','en']){
  const cms=await fetch(`http://127.0.0.1:1338/api/v1/content?locale=${locale}`).then(r=>r.json());
  for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});const url=`${base}/${locale}/${routes[locale].faq}`;assert.equal((await page.goto(url,{waitUntil:'networkidle0'})).status(),200);await cookie(page);
   assert.equal(await page.$eval('[data-help-page] h1',e=>e.textContent),cms.data.faq.title);assert.equal(await page.$$eval('main h1',es=>es.length),1);assert.equal(await page.$eval('link[rel=canonical]',e=>e.href),url);assert.equal(await page.$eval('link[hreflang=en]',e=>e.href),base+'/en/faq');assert.ok((await page.$eval('meta[name=description]',e=>e.content)).includes(cms.data.faq.text));
   for(const[key,id]of[['faq','general'],['shipping','shipping']])assert.deepEqual(await page.$$eval(`[data-faq-group=${id}] summary h3`,es=>es.map(e=>e.textContent)),cms.data[key].items.map(i=>i.title));
   assert.equal(await page.$$eval('[data-faq-question]',es=>es.length),cms.data.faq.items.length+cms.data.shipping.items.length);assert.doesNotMatch(await page.$eval('[data-help-page]',e=>e.textContent),/BORRADOR|DRAFT|UPS|USPS/);assert.equal(await page.$$eval('[data-help-page] .section-divider svg',es=>es.length),2);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.equal(await page.$(`footer a[href="/${locale}/${routes[locale].shipping}"]`),null);assert.ok(await page.$(`footer a[href="/${locale}/${routes[locale].faq}"]`));
   assert.equal(await page.$$eval('[data-faq-group]',es=>es.filter(e=>e.getBoundingClientRect().height>0).length),2);
   assert.ok(await page.$eval('#faq-search',e=>e.getBoundingClientRect().top<760));
   assert.equal(await page.$$eval('[data-help-page] a[href$="/contacto"], [data-help-page] a[href$="/contact"]',es=>es.length),1);
   const pairs=await page.evaluate(()=>{const root=document.querySelector('[data-help-page]'),support=root.querySelector('aside'),card=support.firstElementChild,button=card.querySelector('a');const pair=(text,back)=>[getComputedStyle(text).color,getComputedStyle(back).backgroundColor];return[...Array.from(root.querySelectorAll('[data-faq-group]')).map(group=>pair(group.querySelector('h2'),group)),...Array.from(root.querySelectorAll('[data-faq-group]')).map(group=>pair(group.querySelector('[data-faq-question] h3'),group.querySelector('[data-faq-question]').parentElement)),pair(card.querySelector('h2'),card),pair(button,button),...Array.from(root.querySelectorAll('nav[aria-label] a[href^="#"]')).map(link=>pair(link,link))];});
   for(const pair of pairs)assert.ok(contrast(...pair)>=4.5,`Text contrast ${contrast(...pair).toFixed(2)} must reach 4.5:1`);
   for(const id of ['general','shipping']){
    assert.ok(await page.$eval(`#${id} [data-faq-question]`,e=>e.getBoundingClientRect().height>0));
    const selector=`#${id} [data-faq-question]>summary`;await page.focus(selector);await page.keyboard.press('Enter');assert.equal(await page.$eval(selector,e=>e.parentElement.open),true);await page.keyboard.press('Enter');assert.equal(await page.$eval(selector,e=>e.parentElement.open),false);
    assert.equal(await page.$$eval('[data-faq-group]',es=>es.filter(e=>e.getBoundingClientRect().height>0).length),2);
   }
   if(width===390||width===1440){await page.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:path.join(out,`faq-${locale}-${width}.png`),fullPage:true});}
  }
 }assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
test('FAQ search ignores accents/case, searches answers/categories, handles no results, clears accessibly and never submits navigation',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage();for(const locale of ['es','en']){
  await page.goto(`${base}/${locale}/${routes[locale].faq}`,{waitUntil:'networkidle0'});await cookie(page);const url=page.url(),total=await page.$$eval('[data-faq-question]',es=>es.length);
  await search(page,'flÓrida');assert.ok(await page.$$eval('[data-faq-question]',es=>es.length>0&&es.every(e=>e.textContent.toLowerCase().includes('florida'))));await page.keyboard.press('Enter');assert.equal(page.url(),url);
  assert.equal(await page.$eval('#general>div>span',e=>e.textContent),locale==='es'?'1 pregunta':'1 question');
  assert.equal(await page.$$eval('[data-faq-search] button[aria-label]',es=>es.length),1);
  await page.screenshot({path:path.resolve(`../../tmp/faq_2026-12-08/search-${locale}.png`),fullPage:true});
  await search(page,locale==='es'?'envios':'shipping');assert.ok(await page.$('#shipping'));assert.ok(await page.$$eval('#shipping details',es=>es.length>0));
  await search(page,'qzx-no-result');await page.waitForSelector('[data-faq-empty]');assert.equal(await page.$$eval('[data-faq-question]',es=>es.length),0);assert.match(await page.$eval('#faq-search-status',e=>e.textContent),/^0 /);
  await page.$eval('[data-faq-empty] button',e=>e.click());assert.equal(await page.$eval('#faq-search',e=>e.value),'');assert.equal(await page.$$eval('[data-faq-question]',es=>es.length),total);assert.equal(await page.evaluate(()=>document.activeElement.id),'faq-search');
  await search(page,'<script>');assert.equal(await page.$$eval('[data-faq-question]',es=>es.length),0);assert.equal(await page.$eval('[data-help-page]',e=>e.querySelector('script')),null);
 }
 }finally{await browser.close();}
});
test('Legacy shipping URLs permanently redirect to the FAQ section; product links and sitemap avoid the standalone page',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage();for(const locale of ['es','en']){
  const response=await fetch(`${base}/${locale}/${routes[locale].shipping}`,{redirect:'manual'});assert.equal(response.status,308);assert.equal(new URL(response.headers.get('location'),base).href,`${base}/${locale}/${routes[locale].faq}#shipping`);
  await page.goto(`${base}/${locale}/${routes[locale].shipping}`,{waitUntil:'networkidle0'});await cookie(page);assert.equal(new URL(page.url()).hash,'#shipping');assert.ok(await page.$('[data-help-page=faq] #shipping'));assert.ok(await page.$eval('#shipping [data-faq-question]',e=>e.getBoundingClientRect().height>0));assert.ok(await page.$eval('#shipping',e=>e.getBoundingClientRect().top>=80&&e.getBoundingClientRect().top<400));
  await page.goto(`${base}/${locale}/${locale==='es'?'tienda':'shop'}/arepa-queso`,{waitUntil:'networkidle0'});assert.equal(await page.$eval('[data-information=shipping] a',e=>e.getAttribute('href')),`/${locale}/${routes[locale].faq}#shipping`);
 }const sitemap=await fetch(base+'/sitemap.xml').then(r=>r.text());assert.doesNotMatch(sitemap,/envios-y-devoluciones|shipping-and-returns/);
 }finally{await browser.close();}
});
test('Without JavaScript all published answers remain readable and shipping is a native FAQ anchor',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{const page=await browser.newPage();await page.setJavaScriptEnabled(false);await page.setViewport({width:390,height:900});await page.goto(base+'/es/preguntas-frecuentes',{waitUntil:'networkidle0'});assert.equal(await page.$eval('#faq-search',e=>e.disabled),true);assert.ok(await page.$('#shipping details'));assert.ok(await page.$eval('#general [data-faq-question]',e=>e.getBoundingClientRect().height>0));await page.click('#general [data-faq-question]>summary');assert.equal(await page.$eval('#general [data-faq-question]',e=>e.open),true);await page.goto(base+'/es/envios-y-devoluciones',{waitUntil:'networkidle0'});assert.ok(await page.$('#shipping'));assert.equal(new URL(page.url()).hash,'#shipping');
 }finally{await browser.close();}
});
