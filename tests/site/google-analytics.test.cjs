const {test,afterEach}=require('node:test'),assert=require('node:assert/strict'),load=require('../helpers/load-typescript.cjs');
afterEach(()=>{delete global.window;delete global.document;delete global.location;});
test('Analytics excludes queries, confirmation IDs, unknown routes and admin',()=>{
 const {analyticsPath,analyticsId}=load('src/lib/google-analytics.ts');
 assert.equal(analyticsId(''),'');assert.equal(analyticsId('G-ABC1234567'),'G-ABC1234567');assert.equal(analyticsId('G-ABC<script>'),'');
 assert.equal(analyticsPath('/en/order/private-order-id?token=secret'),'/en/order');
 assert.equal(analyticsPath('/es/tienda/empanada?email=private#details'),'/es/tienda/product');
 assert.equal(analyticsPath('/admin'),'');assert.equal(analyticsPath('/en/unknown/private'),'');
});
test('Analytics loads only with independent consent, deduplicates navigation and stops after revocation',()=>{
 const lib=load('src/lib/google-analytics.ts');let cookie='',requests=[],removed=0;
 global.location={origin:'https://example.com',hostname:'example.com'};
 global.window={};global.document={get cookie(){return cookie;},set cookie(v){cookie=v;},head:{appendChild:s=>requests.push(s.src)},createElement:()=>({dataset:{}}),querySelector:()=>({remove:()=>removed++})};
 const choice=(version,external,analytics)=>{cookie='artisano_cookie_preferences='+encodeURIComponent(JSON.stringify({version,external,analytics,updatedAt:Date.now()}));};
 lib.trackPage('G-ABC1234567','/es');assert.equal(requests.length,0);
 choice(1,true,true);lib.trackPage('G-ABC1234567','/es');assert.equal(requests.length,0,'Legacy external consent never grants analytics');
 choice(2,false,true);lib.trackPage('G-ABC1234567','/es');lib.trackPage('G-ABC1234567','/es?secret=1');lib.trackPage('G-ABC1234567','/en/order/order-id?token=secret');
 assert.equal(requests.length,1);
 const calls=window.dataLayer.map(args=>Array.from(args)),views=calls.filter(args=>args[1]==='page_view');assert.equal(views.length,2);assert.equal(views[1][2].page_location,'https://example.com/en/order');assert.ok(!JSON.stringify(calls).includes('secret'));assert.ok(!JSON.stringify(calls).includes('order-id'));
 choice(2,true,false);lib.trackPage('G-ABC1234567','/es');assert.equal(window['ga-disable-G-ABC1234567'],true);assert.equal(requests.length,1);assert.ok(removed>0);
 choice(2,false,true);lib.trackPage('G-ABC1234567','/es');assert.equal(requests.length,2);assert.equal(window['ga-disable-G-ABC1234567'],false);
});
