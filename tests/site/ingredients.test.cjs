const {test}=require('node:test');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs/promises');
const path=require('node:path');
const source=require('../../src/content/product-ingredients.json');

test('INGREDIENTS: seven complete recipes, declared and unknown allergens, ES/EN, keyboard and SEO',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();await page.setViewport({width:1440,height:1000});
  for(const [locale,route] of [['es','ingredientes'],['en','ingredients']]){
   await page.goto(`http://127.0.0.1:3000/${locale}/${route}`,{waitUntil:'networkidle0'});
   assert.equal(await page.$$eval('main h1',es=>es.length),1);
   assert.equal(await page.$$eval('#ingredient-overview section',es=>es.length),8);
   assert.equal(await page.$$eval('#product-ingredients details',es=>es.length),7);
   assert.ok((await page.$eval('meta[name="description"]',e=>e.content)).length>60);
   assert.ok((await page.$eval('link[rel="canonical"]',e=>e.href)).endsWith(`/${locale}/${route}`));
   assert.doesNotMatch(await page.$eval('main',e=>e.textContent),/gluten.free|sin gluten|sin aditivos|preservative.free|high protein/i);
   const milk=locale==='es'?'Alérgeno declarado: leche':'Declared allergen: milk';
   const egg=locale==='es'?'Alérgeno declarado: huevo':'Declared allergen: egg';
   const pending=locale==='es'?'Alérgenos por confirmar':'Allergens awaiting confirmation';
   for(const product of source){
    const id=`#recipe-${product.slug}`;
    await page.focus(`${id} summary`);await page.keyboard.press('Enter');
    assert.equal(await page.$eval(id,e=>e.open),true);
    const paragraphs=await page.$$eval(`${id} > div > p`,es=>es.map(e=>e.textContent));
    if(locale==='en')assert.equal(paragraphs[0],product.ingredientsEn);
    assert.equal(paragraphs[1],`${product.declaredAllergen==='milk'?milk:product.declaredAllergen==='egg'?egg:pending}.`);
    await page.keyboard.press('Enter');assert.equal(await page.$eval(id,e=>e.open),false);
   }
   await page.click('main a[href$="#product-ingredients"]');
   await page.waitForFunction(()=>{const top=document.querySelector('#product-ingredients').getBoundingClientRect().top;return top>=100&&top<=200;});
   assert.ok(await page.$eval('#product-ingredients',e=>e.getBoundingClientRect().top>=100));
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   const out=path.resolve('../../tmp/ingredients_2026-12-05');await fs.mkdir(out,{recursive:true});
   // Load lazy photos before capturing the complete page.
   await page.$eval('#product-ingredients',e=>e.scrollIntoView());await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   await page.waitForFunction(()=>[...document.querySelectorAll('main img')].every(i=>i.complete&&i.naturalWidth>0));
   await page.screenshot({path:path.join(out,`ingredients-${locale}-desktop.png`),fullPage:true});
  }
 }finally{await browser.close();}
});

test('INGREDIENTS: mobile/tablet expanded recipes remain readable; Home and footer lead to the page',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
  const page=await browser.newPage();
  for(const locale of ['es','en'])for(const width of [320,390,768]){
   const route=locale==='es'?'ingredientes':'ingredients';
   await page.setViewport({width,height:844});await page.goto(`http://127.0.0.1:3000/${locale}/${route}`,{waitUntil:'networkidle0'});
   await page.$eval('#recipe-empanada-carne',e=>e.open=true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.ok(await page.$eval('#recipe-empanada-carne > div',e=>parseFloat(getComputedStyle(e).fontSize)>=14));
   if(width===390)await page.screenshot({path:path.resolve(`../../tmp/ingredients_2026-12-05/ingredients-${locale}-mobile.png`),fullPage:true});
  }
  await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle0'});
  assert.equal(await page.$$eval('#ingredients img',es=>es.length),2);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('#ingredients a')]);
  assert.equal(new URL(page.url()).pathname,'/es/ingredientes');
  assert.equal(await page.$eval('.footer-discover a[href="/es/ingredientes"]',e=>e.textContent),'Nuestros ingredientes');
 }finally{await browser.close();}
});
