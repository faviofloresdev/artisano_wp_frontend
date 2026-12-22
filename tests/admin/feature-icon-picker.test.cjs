const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');
const choices=['gluten-free','corn','handmade','leaf','protein','frozen','soy-free','grain-free'];
const field=(name,type='text',extra={})=>({name,type,label:{es:name,en:name},...extra});
const definition={label:{es:'Características y filtros',en:'Features and filters'},publish:true,fields:[field('code','code'),field('labelEs'),field('labelEn'),field('icon','select',{required:true,choices}),field('iconImageUrl','image'),field('active','checkbox')]};

test('Feature icon library: visual options, live product preview, keyboard, saved value, retry and read-only ES/EN desktop/mobile', {timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 const out=path.resolve(__dirname,'../../../../tmp/feature-icon-picker');await fs.mkdir(out,{recursive:true});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=','base64'),uploadPath=path.join(out,'synthetic-icon.png'),imageUrl='/images/library/'+'a'.repeat(64)+'.webp';await fs.writeFile(uploadPath,png);
 try{for(const locale of ['es','en'])for(const width of [390,1440])for(const canEdit of [true,false]){
  const page=await browser.newPage(),errors=[],writes=[],uploads=[];let failSave=true,uploaded=false;
  await page.setViewport({width,height:1000});page.on('pageerror',e=>errors.push(e.message));
  let row={id:'22222222-2222-4222-8222-222222222222',version:1,state:'draft',values:{code:'synthetic',labelEs:'Característica de prueba',labelEn:'Test feature',icon:'leaf',iconImageUrl:canEdit?'':imageUrl,active:true}};
  await page.setRequestInterception(true);page.on('request',r=>{
   if(r.url().includes(imageUrl))return !canEdit&&locale==='en'&&width===390?r.respond({status:404,contentType:'text/plain',body:''}):r.respond({status:200,contentType:'image/png',body:png});
   if(!r.url().includes('/api/staff/'))return r.continue();const route=new URL(r.url()).pathname;
   let status=200,body={};
   if(route.endsWith('/session'))body={data:{name:'Synthetic preview user',role:canEdit?'editor':'viewer',capabilities:[{action:'attributes.read',locales:['es','en']}]}};
   else if(route==='/api/staff/manage/attributes')body={data:{definition,items:[row],options:{},access:{canEdit,canPublish:false,fields:['*']},pagination:{page:1,total:1,pageSize:25}}};
   else if(route==='/api/staff/manage/media')body={data:{items:uploaded?[{id:'33333333-3333-4333-8333-333333333333',version:1,values:{url:imageUrl,alt:'Synthetic icon',filename:'synthetic-icon.png',folder:'icons',width:40,height:40}}]:[],access:{canEdit},pagination:{page:1,total:uploaded?1:0,pageSize:25}}};
   else if(route==='/api/staff/media/upload'){
    uploads.push(JSON.parse(r.postData()));if(uploads.length===1){return new Promise(resolve=>setTimeout(()=>resolve(r.respond({status:503,contentType:'application/json',body:JSON.stringify({error:{code:'SYNTHETIC_UNAVAILABLE'}})})),700));}else{uploaded=true;body={data:{url:imageUrl,alt:'Synthetic icon'}};}
   }
   else if(route.endsWith('/'+row.id)&&r.method()==='POST'){
    writes.push(JSON.parse(r.postData()));if(failSave){failSave=false;status=503;body={error:{code:'SYNTHETIC_UNAVAILABLE'}};}else{row={...row,version:2,values:writes.at(-1).values};body={data:row};}
   }else{status=501;body={error:{code:'UNEXPECTED_SYNTHETIC_CALL'}};}
   return r.respond({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto(`http://127.0.0.1:3000/admin${locale==='en'?'?lang=en':''}`,{waitUntil:'networkidle0'});
  await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(b=>b.textContent.includes(document.documentElement.lang==='es'?'Características':'Features')).click());
  await page.waitForSelector('.workspace-table tbody button');await page.click('.workspace-table tbody button');await page.waitForSelector('input[type=radio][name=manage-icon]');
  assert.equal(await page.$('#management-language'),null,'Bilingual feature records have no content-language selector');
  assert.equal(await page.$eval('.management-language-note',e=>e.textContent),locale==='es'?'Registro bilingüe: los nombres en español e inglés se editan juntos.':'Bilingual record: Spanish and English names are edited together.');
  assert.ok(await page.$('#manage-labelEs'));assert.ok(await page.$('#manage-labelEn'));
  const radios='input[type=radio][name=manage-icon]';
  assert.equal(await page.$$(radios).then(es=>es.length),8);assert.equal(await page.$eval(radios+':checked',e=>e.value),'leaf');
  assert.equal(await page.$$eval(radios,es=>es.every(e=>!!e.closest('label').querySelector('svg path'))),true);
  const preview=()=>page.$eval('fieldset[aria-describedby="manage-icon-help"] [aria-live=polite]',e=>({name:e.querySelector('strong')?.textContent,svg:e.querySelector('svg')?.innerHTML}));
  assert.equal((await preview()).name,locale==='es'?'Característica de prueba':'Test feature');
  if(canEdit){
   const initial=(await preview()).svg;
   await page.click('#manage-icon-protein + span');assert.equal(await page.$eval(radios+':checked',e=>e.value),'protein');assert.notEqual((await preview()).svg,initial);
   await page.focus('#manage-icon-protein');await page.keyboard.press('ArrowRight');assert.equal(await page.$eval(radios+':checked',e=>e.value),'frozen');
   const nameId=locale==='es'?'#manage-labelEs':'#manage-labelEn';await page.click(nameId,{clickCount:3});await page.type(nameId,locale==='es'?'Mi característica':'My feature');assert.equal((await preview()).name,locale==='es'?'Mi característica':'My feature');
   await page.click('#manage-icon + span');assert.equal(await page.$eval(radios+':checked',e=>e.value),'gluten-free');
   await page.click('#manage-iconImageUrl-choose');await page.waitForSelector('.management-media-tabs');await page.click('.management-media-tabs button:nth-child(2)');await page.waitForSelector('.management-upload input[type=file]',{visible:true});assert.equal(await page.$eval('.management-upload select',e=>e.value),'icons');
   await (await page.$('.management-upload input[type=file]')).uploadFile(uploadPath);await page.type('.management-upload input:not([type=file])','Synthetic icon');
   await page.click('.management-upload button');await page.waitForFunction(()=>document.querySelector('dialog footer button')?.disabled);await page.keyboard.press('Escape');assert.ok(await page.$('dialog[open]'),'Do not close during an upload');await page.waitForFunction(()=>document.querySelector('.management-media > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'No se pudo guardar':'Could not save'));
   await page.click('.management-upload button');await page.waitForFunction(()=>!document.querySelector('.management-media'));assert.equal(uploads.length,2);assert.equal(uploads[0].folder,'icons');assert.equal(uploads[0].requestId,uploads[1].requestId);
   const previewImage='fieldset[aria-describedby="manage-icon-help"] [aria-live=polite] img';assert.equal(await page.$eval(previewImage,e=>e.getAttribute('src')),imageUrl);
   await page.click('#manage-iconImageUrl-remove');
   await page.waitForFunction(()=>!document.querySelector('fieldset[aria-describedby="manage-icon-help"] [aria-live=polite] img'));assert.ok((await preview()).svg);
   await page.click('#manage-iconImageUrl-choose');await page.waitForSelector('.management-media-grid article button');await page.click('.management-media-grid article button');await page.waitForSelector(previewImage);
   await page.click('button[type=submit]');await page.waitForFunction(()=>document.querySelector('.management-editor > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'No se pudo guardar':'Could not save'));
   assert.equal(await page.$eval(radios+':checked',e=>e.value),'gluten-free');await page.click('button[type=submit]');await page.waitForFunction(()=>document.querySelector('.management-editor > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'Cambios guardados':'Changes saved'));
   assert.equal(writes.length,2);assert.equal(writes[0].values.icon,'gluten-free');assert.equal(writes[0].values.iconImageUrl,imageUrl);assert.equal(writes[0].requestId,writes[1].requestId);assert.equal(await page.$eval(radios+':checked',e=>e.value),'gluten-free');
   await page.screenshot({path:path.join(out,`${locale}-${width}.png`),fullPage:true});
  }else{
   if(locale==='en'&&width===390){await page.waitForFunction(()=>!!document.querySelector('fieldset[aria-describedby="manage-icon-help"] [aria-live=polite] svg'));assert.equal(await page.$('fieldset[aria-describedby="manage-icon-help"] [aria-live=polite] img'),null);}
   assert.equal(await page.$$eval(radios,es=>es.every(e=>e.matches(':disabled'))),true);await page.click('#manage-icon-protein + span');assert.equal(await page.$eval(radios+':checked',e=>e.value),'leaf');assert.equal(writes.length,0);assert.equal(await page.$('button[type=submit]'),null);
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
