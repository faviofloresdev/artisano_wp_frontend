const{test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),puppeteer=require('puppeteer-core');
const definition=require('../../../artisanobites_wp_backend/src/cms/definitions.json').find(item=>item.key==='home-reviews');
test('Home reviews: select both library images, inherit and edit descriptions, draft/publish and read-only ES/EN mobile/desktop',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=','base64');
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),writes=[],errors=[];let published=null;
  const media=[1,2].map(index=>({id:String(index),version:1,values:{url:`/images/library/review-${index}.webp`,alt:`Photo ${index}`,filename:`review-${index}.webp`,folder:'home',width:240,height:300}}));
  let row={key:'home-reviews',revision:1,values:{enabled:true,title:'Reviews',text:'Share your experience',primaryLabel:'Instagram',primaryHref:'https://www.instagram.com/artisano.bites/',imageUrl:'',imageAlt:'',secondImageUrl:'',secondImageAlt:'',items:[]},access:{canEdit:true,canPublish:true,editableFields:['*']}};
  page.on('pageerror',error=>errors.push(error.message));await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',request=>{
   const route=new URL(request.url()).pathname;
   if(route.startsWith('/images/library/'))return request.respond({status:200,contentType:'image/png',body:png});
   if(!route.startsWith('/api/staff/'))return request.continue();
   let data;
   if(route.endsWith('/session'))data={name:'Synthetic content editor',role:'administrator',capabilities:[{action:'content.read',locales:['es','en']}]};
   else if(route==='/api/staff/manage/media')data={items:media,access:{canEdit:true},pagination:{total:2}};
   else if(request.method()==='POST'){const body=JSON.parse(request.postData());writes.push(body);row={...row,revision:row.revision+1,...(body.data?{values:body.data}:{})};if(body.operation==='publish')published=structuredClone(row.values);data=row;}
   else data={definitions:[definition],items:[row]};
   return request.respond({status:200,contentType:'application/json',body:JSON.stringify({data})});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(button=>button.textContent.trim()===(document.documentElement.lang==='es'?'Contenido de la web':'Website content')).click());
  await page.waitForSelector('#cms-section');await page.select('#cms-section','home-reviews');await page.waitForSelector('[data-reviews-editor-help]');
  for(const [index,name,altName]of [[0,'imageUrl','imageAlt'],[1,'secondImageUrl','secondImageAlt']]){
   await page.click('#cms-'+name+'-choose');await page.waitForSelector('dialog .management-media-grid article');
   await page.$$eval('dialog .management-media-grid article button',(buttons,index)=>buttons[index].click(),index);
   await page.waitForFunction(()=>!document.querySelector('dialog'));
   assert.equal(await page.$eval('#cms-'+altName,element=>element.value),`Photo ${index+1}`);
   assert.equal(await page.$eval(`[data-field="${name}"] .management-image-preview img`,element=>element.getAttribute('src')),media[index].values.url);
  }
  await page.click('#cms-imageAlt',{count:3});await page.type('#cms-imageAlt','Custom accessible description');
  await page.click('.cms-editor button[type=submit]');await page.waitForFunction(()=>document.querySelector('.cms-editor > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'Borrador guardado':'Draft saved'));
  assert.equal(published,null,'Saving does not publish');assert.equal(writes[0].data.imageUrl,media[0].values.url);assert.equal(writes[0].data.secondImageUrl,media[1].values.url);assert.equal(writes[0].data.imageAlt,'Custom accessible description');assert.equal(writes[0].data.secondImageAlt,'Photo 2');assert.equal(writes[0].locale,locale);
  await page.evaluate(()=>[...document.querySelectorAll('.cms-actions button')].find(button=>button.textContent===(document.documentElement.lang==='es'?'Publicar versión guardada':'Publish saved version')).click());await page.waitForFunction(()=>document.querySelector('.cms-editor > [role=status]')?.textContent.includes(document.documentElement.lang==='es'?'Versión publicada':'Saved version published'));
  assert.ok(published);assert.equal(published.imageUrl,media[0].values.url);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  const output=path.resolve('../../tmp/review-images');await fs.mkdir(output,{recursive:true});await page.screenshot({path:path.join(output,`${locale}-${width}.png`),fullPage:true});
  row.access={canEdit:false,canPublish:false,editableFields:[]};await page.reload({waitUntil:'networkidle0'});await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(button=>button.textContent.trim()===(document.documentElement.lang==='es'?'Contenido de la web':'Website content')).click());await page.waitForSelector('#cms-section');await page.select('#cms-section','home-reviews');await page.waitForSelector('#cms-imageUrl-choose');assert.equal(await page.$eval('#cms-imageUrl-choose',button=>button.disabled),true);await page.close();
 }}finally{await browser.close();}
});
