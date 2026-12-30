const {test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),fs=require('node:fs/promises'),path=require('node:path');

test('Admin image queue: multiple files, per-file validation, partial failure and retry without repeating saved images, ES/EN desktop/mobile',{timeout:120000},async()=>{
 const output=path.resolve(__dirname,'../../../../tmp/media-batch-upload');await fs.mkdir(output,{recursive:true});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL1sAAAAASUVORK5CYII=','base64');
 const files=['first-image.png','second-image.png','third-image.png','too-large.png','unsupported.txt'].map(name=>path.join(output,name));
 await Promise.all(files.map((file,index)=>fs.writeFile(file,index===3?Buffer.alloc(4*1024*1024+1):index===4?'unsupported':png)));
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),calls=[],errors=[],saved=[];let secondFailed=false;
  page.on('pageerror',error=>errors.push(error.message));await page.setViewport({width,height:1000});await page.setRequestInterception(true);
  page.on('request',async request=>{
   const route=new URL(request.url()).pathname;
   if(route.startsWith('/images/library/'))return request.respond({status:200,contentType:'image/png',body:png});
   if(!route.startsWith('/api/staff/'))return request.continue();
   let status=200,body={};
   if(route.endsWith('/session'))body={data:{name:'Synthetic media editor',role:'editor',capabilities:[{action:'media.read',locales:['es','en']}]}};
   else if(route==='/api/staff/manage/media')body={data:{items:saved,pagination:{total:saved.length},access:{canEdit:true}}};
   else if(route==='/api/staff/media/upload'){
    const payload=JSON.parse(request.postData());calls.push(payload);
    await new Promise(resolve=>setTimeout(resolve,150));
    if(payload.filename==='second-image.png'&&!secondFailed){secondFailed=true;status=503;body={error:{code:'UNAVAILABLE'}};}
    else{const url='/images/library/'+payload.filename;saved.push({id:payload.requestId,version:1,values:{url,alt:payload.alt,filename:payload.filename,folder:payload.folder,width:1,height:1}});body={data:{url,alt:payload.alt}};}
   }else{status=503;body={error:{code:'NOT_USED'}};}
   return request.respond({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.goto('http://127.0.0.1:3000/admin'+(locale==='en'?'?lang=en':''),{waitUntil:'networkidle0'});
  await page.evaluate(()=>[...document.querySelectorAll('.workspace-sidebar nav button')].find(button=>button.textContent.trim()===(document.documentElement.lang==='es'?'Imágenes':'Images')).click());
  await page.waitForSelector('#media-file');assert.equal(await page.$eval('#media-file',input=>input.multiple),true);
  await (await page.$('#media-file')).uploadFile(...files);
  await page.waitForFunction(()=>document.querySelectorAll('[data-upload-status]').length===5);
  assert.equal(await page.$$eval('[data-upload-status=invalid]',items=>items.length),2);
  assert.equal(await page.$eval('#media-alt',input=>input.value),'first image');
  await page.click('#media-alt',{count:3});await page.keyboard.press('Backspace');
  assert.equal(await page.$eval('[data-media-upload]',button=>button.disabled),true,'Description is required');
  await page.type('#media-alt','Edited image description');await page.select('#media-folder','home');
  const clickUpload=()=>page.evaluate(()=>document.querySelector('[data-media-upload]').click());
  await clickUpload();await page.waitForFunction(()=>document.querySelector('[data-upload-status=uploading]'));
  assert.equal(await page.$eval('#media-file',input=>input.disabled),true);await clickUpload();
  await page.waitForFunction(()=>document.querySelectorAll('[data-upload-status=saved]').length===2&&!document.querySelector('[data-upload-status=uploading]'));
  assert.equal(calls.length,3);assert.equal(calls[0].alt,'Edited image description');assert.ok(calls.every(call=>call.folder==='home'&&call.locale===locale&&call.base64));
  assert.equal(await page.$$eval('[data-upload-status=failed]',items=>items.length),1);
  await clickUpload();await page.waitForFunction(()=>document.querySelectorAll('[data-upload-status=saved]').length===3);
  assert.equal(calls.length,4);assert.equal(calls[1].requestId,calls[3].requestId);assert.equal(calls[3].filename,'second-image.png');assert.equal(saved.length,3);
  await page.waitForFunction(()=>document.querySelectorAll('.management-media-grid article').length===3);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
  await page.screenshot({path:path.join(output,`${locale}-${width}.png`),fullPage:true});
  // Selecting an already queued file does not upload it twice.
  await (await page.$('#media-file')).uploadFile(files[0]);assert.equal(await page.$$eval('[data-upload-status]',items=>items.length),5);
  assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
