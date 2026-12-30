const {test,afterEach}=require('node:test'),assert=require('node:assert/strict'),load=require('../helpers/load-typescript.cjs');
afterEach(()=>{delete global.window;delete global.document;});
function setup(){
 const scripts=[],options=new Map(),removed=[];let sequence=0,tokens=0;
 global.window={turnstile:{render:(element,config)=>{const id=String(++sequence);options.set(id,config);return id;},execute:id=>options.get(id).callback('fresh-'+(++tokens)),reset:()=>{},remove:id=>removed.push(id)}};
 global.document={createElement:()=>({dataset:{},remove(){}}),head:{append:script=>scripts.push(script)}};
 return{lib:load('src/lib/turnstile.ts'),scripts,options,removed};
}
test('Turnstile shares SDK, separates form actions, renews tokens and removes unmounted widgets',async()=>{
 const {lib,scripts,options,removed}=setup(),contact=lib.createTurnstileChallenge({},'public','contact','es'),newsletter=lib.createTurnstileChallenge({},'public','newsletter','en');
 const a=contact.prepare(),b=newsletter.prepare();assert.equal(scripts.length,1);scripts[0].onload();await Promise.all([a,b]);
 assert.deepEqual([...options.values()].map(option=>option.action),['contact','newsletter']);assert.ok([...options.values()].every(option=>option.execution==='execute'&&option.appearance==='interaction-only'));
 assert.equal(await contact.execute(),'fresh-1');assert.equal(await contact.execute(),'fresh-2');assert.equal(await newsletter.execute(),'fresh-3');contact.destroy();newsletter.destroy();assert.equal(removed.length,2);
 await assert.rejects(contact.execute(),/CONTACT_NOT_CONFIGURED/);
});
test('Turnstile SDK failure retries; absent configuration and challenge errors fail closed',async()=>{
 const {lib,scripts,options}=setup(),missing=lib.createTurnstileChallenge({},'','contact','es');await assert.rejects(missing.execute(),/CONTACT_NOT_CONFIGURED/);assert.equal(scripts.length,0);
 const challenge=lib.createTurnstileChallenge({},'public','contact','es'),failed=challenge.prepare();scripts[0].onerror();await assert.rejects(failed,/CONTACT_VERIFICATION_FAILED/);
 const retry=challenge.prepare();scripts[1].onload();await retry;window.turnstile.execute=id=>options.get(id)['error-callback']();await assert.rejects(challenge.execute(),/CONTACT_VERIFICATION_FAILED/);
 window.turnstile.execute=id=>options.get(id).callback('new-token');assert.equal(await challenge.execute(),'new-token');challenge.destroy();
});
