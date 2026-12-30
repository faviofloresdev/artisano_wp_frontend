const{test,afterEach}=require('node:test'),assert=require('node:assert/strict'),load=require('../helpers/load-typescript.cjs');
const lib=()=>load('src/lib/cookie-consent.ts');
afterEach(()=>{delete global.document;delete global.window;delete global.location;});
test('Cookie preference parsing rejects malformed, outdated, expired, future and wrongly typed choices',()=>{
 const{parseConsent,consentLifetime}=lib(),now=Date.now(),encode=v=>encodeURIComponent(JSON.stringify(v));
 for(const v of ['broken','%notencoded',encode({version:2,external:true,updatedAt:now}),encode({version:1,external:'true',updatedAt:now}),encode({version:1,external:true,updatedAt:now+1}),encode({version:1,external:true,updatedAt:now-consentLifetime*1000})])assert.equal(parseConsent(v,now),null);
 assert.deepEqual(parseConsent(encode({version:1,external:false,updatedAt:now}),now),{version:2,external:false,analytics:false,updatedAt:now});assert.equal(lib().readConsent(),null);
});
test('Consent is persisted only on an explicit choice, with bounded lifetime and secure cookie attributes',()=>{
 const c=lib();let cookie='',written='',events=0;global.location={protocol:'https:'};global.window={dispatchEvent:()=>events++};global.document={get cookie(){return cookie;},set cookie(v){written=v;cookie=v.split(';')[0];}};
 assert.equal(c.readConsent(),null);assert.equal(written,'');assert.equal(c.saveConsent(false),true);assert.equal(c.hasExternalConsent(),false);assert.match(written,/Path=\/; Max-Age=15552000; SameSite=Lax; Secure/);assert.equal(c.saveConsent(true),true);assert.equal(c.hasExternalConsent(),true);assert.equal(events,2);
});
test('Unavailable cookie storage keeps the choice for the current tab without crashing',()=>{
 const c=lib();global.location={protocol:'http:'};global.window={dispatchEvent:()=>{}};global.document={get cookie(){throw Error('blocked');},set cookie(v){throw Error('blocked');}};
 assert.equal(c.saveConsent(true),false);assert.equal(c.hasExternalConsent(),true);assert.equal(c.saveConsent(false),false);assert.equal(c.hasExternalConsent(),false);
});
test('Maps loader blocks external calls before acceptance and after rejection, even if an SDK exists',async()=>{
 let cookie='',imports=0;global.document={get cookie(){return cookie;}};global.window={google:{maps:{importLibrary:async()=>{imports++;return{simulated:true};}}}};
 const{loadGoogleLibrary}=load('src/lib/google-address.ts');
 await assert.rejects(loadGoogleLibrary('fake','maps'),/MAPS_CONSENT_REQUIRED/);assert.equal(imports,0);
 cookie='artisano_cookie_preferences='+encodeURIComponent(JSON.stringify({version:1,external:true,updatedAt:Date.now()}));assert.deepEqual(await loadGoogleLibrary('fake','maps'),{simulated:true});assert.equal(imports,1);
 cookie='artisano_cookie_preferences='+encodeURIComponent(JSON.stringify({version:1,external:false,updatedAt:Date.now()}));await assert.rejects(loadGoogleLibrary('fake','places'),/MAPS_CONSENT_REQUIRED/);assert.equal(imports,1);
});
