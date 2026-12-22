const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const routes={es:['tienda','nosotros','ingredientes','compra-local','contacto','preguntas-frecuentes','privacidad','terminos-y-condiciones'],en:['shop','about','ingredients','where-to-buy','contact','faq','privacy','terms']};

test('All interior banners share the same responsive height, wave boundary and readable content; Home keeps its own hero',async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const out=path.resolve('../../tmp/interior_heroes_2026-12-08');
 try{
  await fs.mkdir(out,{recursive:true});
  const page=await browser.newPage();
  await page.setRequestInterception(true);page.on('request',r=>/googleapis\.com|google\.com\/recaptcha|gstatic\.com/.test(r.url())?r.abort():r.continue());
  for(const locale of ['es','en'])for(const width of [320,390,768,1440]){
   await page.setViewport({width,height:1000});
   for(const route of routes[locale]){
    const url=`http://127.0.0.1:3000/${locale}/${route}`;
    assert.equal((await page.goto(url,{waitUntil:'networkidle2'})).status(),200,url);
    if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');
    await page.evaluate(()=>document.fonts.ready);
    const view=await page.evaluate(()=>{
     const hero=document.querySelector('.interior-hero'),box=hero.getBoundingClientRect();
     const wave=hero.nextElementSibling?.classList.contains('section-divider')?hero.nextElementSibling:hero.querySelector('.section-divider');
     const text=[...hero.querySelectorAll('h1,[data-hero-eyebrow],[data-hero-description],a')].filter(e=>e.getClientRects().length);
     return{height:box.height,width:box.width,waveBottom:wave?.getBoundingClientRect().bottom,heroBottom:box.bottom,overflow:document.documentElement.scrollWidth>innerWidth,content:text.map(e=>({text:e.textContent,top:e.getBoundingClientRect().top-box.top,bottom:e.getBoundingClientRect().bottom-box.top,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}))};
    });
    assert.equal(view.height,width<=760?460:480,`${url} at ${width}`);
    assert.equal(view.overflow,false,`${url} overflows at ${width}`);
    assert.ok(Math.abs(view.waveBottom-view.heroBottom)<2,`${url} wave boundary at ${width}`);
    for(const item of view.content){assert.ok(item.top>=0&&item.bottom<view.height-(width<=600?56:80)+2,`${url} text overlaps wave at ${width}: ${JSON.stringify(item)}`);assert.ok(item.left>=0&&item.right<=width+1,`${url} text exceeds viewport at ${width}`);}
    if(locale==='es'&&(width===390||width===1440))await page.screenshot({path:path.join(out,`${route}-${width}.png`),clip:{x:0,y:0,width,height:760}});
   }
  }
  for(const width of [390,1440]){
   await page.setViewport({width,height:1000});await page.goto('http://127.0.0.1:3000/es',{waitUntil:'networkidle2'});
   assert.equal(await page.$('.interior-hero'),null);
   assert.ok(await page.$eval('.home-hero',e=>e.getBoundingClientRect().height>480));
  }
 }finally{await browser.close();}
});
