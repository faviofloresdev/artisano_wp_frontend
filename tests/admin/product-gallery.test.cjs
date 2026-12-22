const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),path=require('node:path'),fs=require('node:fs/promises');
const photos=Array.from({length:7},(_,i)=>'/images/gallery-test-'+i+'.webp');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=','base64');
const field=(name,type='text')=>({name,type,label:{es:name,en:name}});
const definition={label:{es:'Productos',en:'Products'},publish:true,fields:[field('code','code'),field('name'),field('imageUrl','image'),field('secondaryImageUrl','image'),field('galleryUrls','images'),field('imageAlt'),field('active','checkbox')]};
test('Admin product gallery: legacy fallback, add seven images, ordering, primary, remove, retry, duplicate and reader ES/EN desktop/mobile',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const out=path.resolve(__dirname,'../../../../tmp/product-gallery');await fs.mkdir(out,{recursive:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440])for(const canEdit of [true,false]){
  const page=await browser.newPage(),writes=[],errors=[];let fail=true,row={id:'22222222-2222-4222-8222-222222222222',version:1,state:'draft',values:{code:'gallery-test',name:'Gallery test',imageUrl:photos[0],secondaryImageUrl:photos[1],imageAlt:'Test photos',active:true}};
  await page.setViewport({width,height:1000});page.on('pageerror',e=>errors.push(e.message));
  await page.setRequestInterception(true);page.on('request',r=>{
   if(r.url().includes('/images/gallery-test-'))return r.respond({status:200,contentType:'image/png',body:png});
   if(!r.url().includes('/api/staff/'))return r.continue();const route=new URL(r.url()).pathname;let status=200,body={};
   if(route.endsWith('/session'))body={data:{name:'Synthetic gallery user',role:canEdit?'editor':'viewer',capabilities:[{action:'products.read',locales:['es','en']}]}};
   else if(route==='/api/staff/manage/products')body={data:{definition,items:[row],options:{},access:{canEdit,canPublish:false,canArchive:false,fields:['*']},pagination:{page:1,total:1,pageSize:25}}};
   else if(route==='/api/staff/manage/media')body={data:{items:photos.map((url,i)=>({id:String(i),version:1,values:{url,alt:'Photo '+i,filename:'photo-'+i,folder:'products',width:80,height:80}})),access:{canEdit},pagination:{page:1,total:7,pageSize:25}}};
   else if(route.startsWith('/api/staff/manage/products/')&&r.method()==='POST'){writes.push(JSON.parse(r.postData()));if(fail){fail=false;status=503;body={error:{code:'SYNTHETIC_UNAVAILABLE'}};}else{row={...row,version:2,values:writes.at(-1).values};body={data:row};}}
   else{status=501;body={error:{code:'UNEXPECTED_SYNTHETIC_CALL'}};}return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
  await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(b=>b.textContent.trim()===(document.documentElement.lang==='es'?'Productos':'Products')).click());
  await page.waitForSelector('.workspace-table tbody button');await page.click('.workspace-table tbody button');await page.waitForSelector('#manage-galleryUrls');
  const count=()=>page.$$eval('#manage-galleryUrls>ol>li',els=>els.length);
  assert.equal(await count(),2);assert.equal(await page.$('#manage-imageUrl-choose'),null);
  if(canEdit){
   await page.click('#manage-galleryUrls-add');await page.waitForSelector('dialog[open] .management-media-grid article');
   assert.equal(await page.$eval('dialog',e=>e.matches(':modal')),true);
   assert.equal(await page.$eval('.management-media-grid article button',e=>e.disabled),true,'Already selected photos are marked and cannot be added twice');
   await page.screenshot({path:path.join(out,`library-${locale}-${width}.png`),fullPage:false});
   await page.click('.management-media-tabs [role=tab]');await page.keyboard.press('ArrowRight');await page.waitForSelector('.management-upload',{visible:true});
   const alignment=await page.evaluate(()=>{const panel=document.querySelector('.management-upload').getBoundingClientRect(),button=document.querySelector('.management-upload-actions button').getBoundingClientRect(),folder=document.querySelector('.management-upload select').getBoundingClientRect();return{button:button.right,folder:folder.right,below:button.top>=folder.bottom,inside:button.right<=panel.right};});
   assert.ok(Math.abs(alignment.button-alignment.folder)<2&&alignment.below&&alignment.inside,'Upload action aligns with the field edge in its own action row');
   assert.ok(await page.$eval('dialog',e=>e.getBoundingClientRect().width<=innerWidth&&e.getBoundingClientRect().height<=innerHeight));
   await page.screenshot({path:path.join(out,`upload-${locale}-${width}.png`),fullPage:false});
   await page.keyboard.press('ArrowLeft');await page.waitForSelector('.management-media-grid',{visible:true});
   for(let i=2;i<7;i++){await page.evaluate(i=>[...document.querySelectorAll('.management-media-grid article')][i].querySelector('button').click(),i);await page.waitForFunction(n=>document.querySelectorAll('#manage-galleryUrls>ol>li').length===n,{},i+1);}
   assert.equal(await count(),7);
   await page.evaluate(()=>[...document.querySelectorAll('dialog footer button')].find(b=>/Listo|Done/.test(b.textContent)).click());
   await page.waitForFunction(()=>!document.querySelector('dialog'));
   assert.equal(await page.evaluate(()=>document.activeElement?.id),'manage-galleryUrls-add','Focus returns to gallery without a jump');
   await page.evaluate(()=>[...document.querySelectorAll('#manage-galleryUrls>ol>li')][6].querySelector(':scope>button').click());
   let ordered=[photos[6],...photos.slice(0,6)];
   assert.deepEqual(await page.$$eval('#manage-galleryUrls>ol>li>img',els=>els.map(e=>new URL(e.src).pathname)),ordered);
   await page.evaluate(()=>document.querySelector('[aria-label="'+(document.documentElement.lang==='es'?'Quitar foto':'Remove photo')+' 3"]').click());ordered.splice(2,1);assert.equal(await count(),6);
   await page.click('#manage-galleryUrls-add');await page.waitForSelector('dialog[open]');const scrollBeforeClose=await page.evaluate(()=>scrollY);await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog'));assert.equal(await count(),6,'Closing retains selected photos');assert.equal(await page.evaluate(()=>scrollY),scrollBeforeClose,'Closing restores the same viewport');
   await page.click('button[type=submit]');await page.waitForFunction(()=>document.querySelector('button[type=submit]')?.disabled===false);await page.click('button[type=submit]');
   await page.waitForFunction(()=>document.querySelector('.management-editor > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'Cambios guardados':'Changes saved'));
   assert.equal(writes.length,2);assert.deepEqual(writes[1].values.galleryUrls,ordered);assert.equal(writes[0].requestId,writes[1].requestId);assert.equal(writes[1].values.imageUrl,ordered[0]);assert.equal(writes[1].values.secondaryImageUrl,ordered[1]);
   await page.screenshot({path:path.join(out,`${locale}-${width}.png`),fullPage:true});
   await page.evaluate(()=>[...document.querySelectorAll('.management-editor button')].find(b=>b.textContent.trim()===(document.documentElement.lang==='es'?'Duplicar':'Duplicate')).click());assert.equal(await count(),6);assert.equal(writes.length,2,'Duplicate only prepares an unsaved copy');
  }else{assert.equal(await page.$eval('#manage-galleryUrls-add',e=>e.disabled),true);assert.equal(writes.length,0);}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No page overflow');assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
