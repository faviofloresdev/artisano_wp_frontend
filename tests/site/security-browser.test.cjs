const{test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),puppeteer=require('puppeteer-core');
test('Security headers preserve hydration and external SDK loading and prevent framing the admin',{timeout:120000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),output=path.resolve('../../tmp/security-hardening');let embedder;
 try{
  await fs.mkdir(output,{recursive:true});
  for(const[route,width]of [['/es',390],['/en',1440],['/admin',1440]]){
   const page=await browser.newPage(),errors=[];await page.setViewport({width,height:900});page.on('pageerror',e=>errors.push(e.message));
   await page.evaluateOnNewDocument(()=>{window.cspViolations=[];document.addEventListener('securitypolicyviolation',e=>window.cspViolations.push({directive:e.effectiveDirective,uri:e.blockedURI}));});
   const response=await page.goto('http://127.0.0.1:3000'+route,{waitUntil:'domcontentloaded',timeout:60000});assert.equal(response.status(),200);assert.equal(response.headers()['x-frame-options'],'DENY');assert.match(response.headers()['content-security-policy'],/frame-ancestors 'none'/);
   await page.waitForSelector('h1');if(route!=='/admin'){
    await page.waitForFunction(()=>!!window.turnstile,{timeout:20000});
    if(await page.$('[data-cookie-accept]'))await page.click('[data-cookie-accept]');
    if(await page.$('[data-instagram-posts]')){await page.$eval('[data-instagram-posts]',e=>e.scrollIntoView());await page.waitForFunction(()=>!!window.instgrm?.Embeds,{timeout:20000});}
   }else{await page.waitForSelector('input[type=email]');await page.type('input[type=email]','synthetic@example.invalid');assert.equal(await page.$eval('input[type=email]',e=>e.value),'synthetic@example.invalid');}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(await page.evaluate(()=>window.cspViolations),[]);assert.deepEqual(errors,[]);await page.screenshot({path:path.join(output,route.replaceAll('/','')+'.png')});await page.close();
  }
  embedder=http.createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<iframe src="http://127.0.0.1:3000/admin"></iframe>');});await new Promise(r=>embedder.listen(0,'127.0.0.1',r));
  const page=await browser.newPage(),messages=[];page.on('console',m=>messages.push(m.text()));await page.goto('http://127.0.0.1:'+embedder.address().port,{waitUntil:'load'});await new Promise(r=>setTimeout(r,1000));
  assert.ok(messages.some(m=>/frame-ancestors|X-Frame-Options/i.test(m)),'Browser must report rejected framing');
  for(const frame of page.frames().slice(1))assert.equal(await frame.$('input[type=email]'),null,'Admin form must not be embedded');await page.close();
 }finally{await browser.close();if(embedder)await new Promise(r=>embedder.close(r));}
});
