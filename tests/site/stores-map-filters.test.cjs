const{test}=require('node:test'),assert=require('node:assert/strict'),puppeteer=require('puppeteer-core'),path=require('node:path');
const sdk=`window.mapFeatures=[];window.mapCreations=0;class MapView{constructor(host){window.mapCreations++;host.textContent='Map SDK fixture';window.testMap=this;this.data={forEach:fn=>window.mapFeatures.slice().forEach(fn),remove:f=>window.mapFeatures=window.mapFeatures.filter(x=>x!==f),addGeoJson:json=>{window.mapFeatures=json.features.map(f=>({getId:()=>f.id,point:f.geometry.coordinates}))},setStyle:fn=>{},addListener:()=>({remove(){}})}}setCenter(point){this.center=point}setZoom(zoom){this.zoom=zoom}fitBounds(bounds){this.bounds=bounds}}window.google={maps:{importLibrary:async()=>({Map:MapView})}};window.artisanoMapsReady();`;
test('Map stays mounted for traditional arepa, empty filters and recovery; locations and markers stay synchronized ES/EN',{timeout:90000},async()=>{
 const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{for(const locale of ['es','en'])for(const width of [390,1440]){
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height:1000});
  await page.setCookie({name:'artisano_cookie_preferences',value:encodeURIComponent(JSON.stringify({version:1,external:true,updatedAt:Date.now()})),url:'http://127.0.0.1:3000/'});
  await page.setRequestInterception(true);let loads=0;page.on('request',r=>r.url().startsWith('https://maps.googleapis.com/maps/api/js?')?(loads++,r.respond({contentType:'application/javascript',body:sdk})):r.continue());
  await page.goto(`http://127.0.0.1:3000/${locale}/${locale==='es'?'compra-local':'where-to-buy'}`,{waitUntil:'networkidle0'});await page.waitForFunction(()=>window.mapFeatures?.length>0);
  const creations=await page.evaluate(()=>window.mapCreations);await page.$eval('[data-retailer-code=key-food]',e=>e.click());
  const product=await page.$eval('#store-product',e=>[...e.options].find(p=>/Arepa tradicional|Traditional arepa/i.test(p.textContent)).value);
  await page.$eval(`#retailer-assortment button[data-product-id="${product}"]`,e=>e.click());await page.waitForFunction(()=>window.mapFeatures?.length===1&&window.mapFeatures[0].getId()==='qa-tampa');
  assert.deepEqual(await page.evaluate(()=>window.mapFeatures[0].point),[-82.4572,27.9506]);assert.equal(await page.$eval('[data-store-map] [role=region]',e=>e.hidden),false);assert.equal(await page.$('[data-store-map-notice]'),null);
  assert.equal(await page.$eval('[data-store-code]',e=>e.dataset.storeCode),'qa-tampa');assert.deepEqual(await page.evaluate(()=>window.testMap.center),{lat:27.9506,lng:-82.4572});
  await page.type('#store-search','no-match-123');await page.waitForFunction(()=>window.mapFeatures.length===0);assert.equal(await page.$eval('[data-store-map] [role=region]',e=>e.hidden),false);assert.ok(await page.$('[data-store-map-notice]'));
  await page.$eval('form[role=search] button',e=>e.click());await page.waitForFunction(()=>window.mapFeatures.length===1);assert.equal(await page.evaluate(()=>window.mapCreations),creations);assert.equal(loads,1);
  await page.screenshot({path:path.resolve(__dirname,`../../../../tmp/tampa-map-${locale}-${width}.png`),fullPage:true});assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();}
});
