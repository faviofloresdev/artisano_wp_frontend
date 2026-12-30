const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),{spawn}=require('node:child_process'),puppeteer=require('puppeteer-core');
const project=path.resolve(__dirname,'../..'),output=path.resolve(project,'../../tmp/service-errors');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function listen(server){await new Promise(r=>server.listen(0,'127.0.0.1',r));return server.address().port;}
async function run(cmd,args,options){const child=spawn(cmd,args,options);let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);const code=await new Promise(r=>child.on('exit',r));return{code,log};}
test('Custom errors: production browser 404s, backend outages, retries, offline and global/admin boundaries',{timeout:300000},async()=>{
 await fs.mkdir(output,{recursive:true});const runtime=await fs.mkdtemp(path.join(output,'runtime-'));let mode='healthy',server,browser,serverLog='';
 const gateway=http.createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://localhost'),cms=url.pathname==='/api/v1/content',catalog=url.pathname.startsWith('/api/v1/catalog/');
  if(mode==='offline')return req.socket.destroy();
  if(mode==='cms-status'&&cms||mode==='catalog-status'&&catalog){res.writeHead(503,{'Content-Type':'application/json'});return res.end('{"code":"UNAVAILABLE"}');}
  if(mode==='cms-json'&&cms){res.writeHead(200,{'Content-Type':'application/json'});return res.end('not-json');}
  if(mode==='cms-timeout'&&cms){setTimeout(()=>{if(!res.destroyed){res.writeHead(503);res.end();}},6000);return;}
  if(mode==='catalog-json'&&catalog){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"data":null}');}
  const upstream=await fetch(new URL(req.url,'http://127.0.0.1:18338'),{signal:AbortSignal.timeout(10000)});res.writeHead(upstream.status,{'Content-Type':upstream.headers.get('content-type')||'application/json'});res.end(Buffer.from(await upstream.arrayBuffer()));
 }catch{if(!res.headersSent)res.writeHead(503);res.end();}});
 try{
  const upstreamPort=await listen(gateway),portProbe=http.createServer(),port=await listen(portProbe);await new Promise(r=>portProbe.close(r));
  const origin='http://127.0.0.1:'+port;
  for(const name of ['package.json','package-lock.json','tsconfig.json','next-env.d.ts','next.config.ts','postcss.config.mjs'])await fs.copyFile(path.join(project,name),path.join(runtime,name));
  await fs.cp(path.join(project,'src'),path.join(runtime,'src'),{recursive:true});
  for(const name of ['node_modules','public'])await fs.symlink(path.join(project,name),path.join(runtime,name),'junction');
  const fixture="export const dynamic='force-dynamic';export default function Page(){throw Error('PRIVATE_SYNTHETIC_RENDER_FAILURE');}";
  for(const route of ['src/app/[locale]/error-check-fixture','src/app/(admin)/admin/error-check-fixture']){await fs.mkdir(path.join(runtime,route),{recursive:true});await fs.writeFile(path.join(runtime,route,'page.tsx'),fixture);}
  const layout=path.join(runtime,'src/app/[locale]/layout.tsx');await fs.writeFile(layout,"import fs from 'node:fs';\n"+(await fs.readFile(layout,'utf8')).replace('  const cms = await webContent(locale);',"  if(fs.existsSync('layout-failure.flag'))throw Error('PRIVATE_SYNTHETIC_LAYOUT_FAILURE');\n  const cms = await webContent(locale);"));
  const env={...process.env,NODE_ENV:'production',SITE_URL:origin,CMS_URL:'http://127.0.0.1:'+upstreamPort,STRAPI_URL:'http://127.0.0.1:'+upstreamPort,LOCAL_CATALOG_URL:'',TURNSTILE_SITE_KEY:'',GOOGLE_MAPS_BROWSER_KEY:'',NEXT_TELEMETRY_DISABLED:'1'};
  const build=await run(process.execPath,[path.join(project,'node_modules/next/dist/bin/next'),'build','--webpack'],{cwd:runtime,env,windowsHide:true});await fs.writeFile(path.join(output,'build.log'),build.log);assert.equal(build.code,0,build.log.slice(-6000));
  server=spawn(process.execPath,[path.join(project,'node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:runtime,env,windowsHide:true});server.stdout.on('data',b=>serverLog+=b);server.stderr.on('data',b=>serverLog+=b);
  for(let i=0;i<90;i++){try{const r=await fetch(origin+'/es');if(r.ok)break;}catch{}await delay(500);if(i===89)throw Error('Isolated production server did not start: '+serverLog.slice(-1000));}
  browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,protocolTimeout:15000});const page=await browser.newPage(),network=await page.createCDPSession();
  const visit=async(route)=>{await page.goto(origin+route,{waitUntil:'networkidle0'});if(await page.$('[data-cookie-reject]'))await page.click('[data-cookie-reject]');};
  const state=async(kind)=>{await page.waitForSelector(`[data-service-state="${kind}"]`);assert.equal(await page.$$eval('main h1',es=>es.length),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.doesNotMatch(await page.$eval('body',e=>e.innerText),/PRIVATE_SYNTHETIC|ECONNREFUSED|fetch failed|Application error:|client-side exception/i);};
  for(const locale of ['es','en'])for(const width of [1440,390,320]){
   await page.setViewport({width,height:1000});const shop=locale==='es'?'tienda':'shop';
   for(const route of [`/${locale}/missing-page`,`/${locale}/${shop}/missing-product`,`/${locale}/missing/deeper/path`]){await visit(route);await state('not-found');assert.match(await page.$eval('h1',e=>e.textContent),locale==='es'?/camino/:/path/);assert.ok(await page.$(`a[href="/${locale}"]`));assert.ok(await page.$('meta[name=robots][content*="noindex"]'));}
   if(width!==320)await page.screenshot({path:path.join(output,`404-${locale}-${width}.png`),fullPage:true});
  }
  await visit('/invalid-locale');await state('not-found');assert.ok((await page.$eval('body',e=>e.innerText)).includes('ARTISANO'));
  console.log('Custom 404 checks passed.');
  for(const failure of ['offline','cms-status','cms-json','cms-timeout']){
   console.log('Checking upstream failure:',failure);
   mode=failure;for(const locale of ['es','en']){await visit('/'+locale+'/catering');await state('unavailable');assert.ok(await page.$('[data-error-retry]'));}
   if(failure==='cms-status'){await page.setViewport({width:1440,height:1000});await page.screenshot({path:path.join(output,'technical-desktop.png'),fullPage:true});await page.setViewport({width:390,height:1000});await page.screenshot({path:path.join(output,'technical-mobile.png'),fullPage:true});}
   mode='healthy';await page.click('[data-error-retry]');await page.waitForSelector('[data-catering-page]');assert.equal(await page.$('[data-service-state]'),null);
  }
  for(const failure of ['catalog-status','catalog-json']){
   console.log('Checking catalog failure and offline recovery:',failure);
   mode=failure;await visit('/en/shop');await state('unavailable');assert.equal(await page.$('[data-service-state="not-found"]'),null);
   await network.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});await page.waitForSelector('[data-connection-notice]');await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('offline'));await network.send('Network.overrideNetworkState',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await page.waitForFunction(()=>!document.querySelector('[data-connection-notice]'));
   mode='healthy';await page.click('[data-error-retry]');await page.waitForSelector('.product-grid');assert.equal(await page.$('[data-service-state]'),null);
  }
  mode='catalog-status';await visit('/es');await page.waitForSelector('[data-service-state=unavailable] h2');assert.equal(await page.$$eval('h1',es=>es.length),1);mode='healthy';
  console.log('Checking segment, admin and global render boundaries.');
  await visit('/en/error-check-fixture');await state('unexpected');assert.match(await page.$eval('h1',e=>e.textContent),/expected/);
  await visit('/admin/error-check-fixture');await state('unexpected');assert.ok(await page.$('[data-service-state] a[href="/admin"]'));
  await fs.writeFile(path.join(runtime,'layout-failure.flag'),'1');await visit('/en');await state('unexpected');assert.equal(await page.$eval('html',e=>e.lang),'en');assert.ok(await page.$('header a[aria-label]'));
  await fs.unlink(path.join(runtime,'layout-failure.flag'));await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),page.click('[data-error-retry]')]);await page.waitForSelector('.hero-carousel');assert.equal(await page.$('[data-service-state]'),null);
  await fs.writeFile(path.join(output,'server.log'),serverLog);
 }finally{await fs.writeFile(path.join(output,'server.log'),serverLog).catch(()=>{});if(browser){await Promise.race([browser.close(),delay(5000)]);browser.process()?.kill();}server?.kill();gateway.closeAllConnections();await new Promise(r=>gateway.close(r));}
});
