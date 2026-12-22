const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');

test('Staff proxy: slow successful auth keeps cookies; invalid challenge and timeout fail safely without retries', {timeout:55000}, async()=>{
 const source=path.resolve('src/app/api/staff/[...path]/route.ts');
 const compiled=ts.transpileModule(fs.readFileSync(source,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const mod=new Module(source,module);mod.filename=source;mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(compiled,source);
 let scenario='slow',calls=0;
 const timers=new Set();
 const server=http.createServer((req,res)=>{calls++;req.resume();
  if(scenario==='hang')return;
  const delay=scenario==='slow'?9200:0;
  const timer=setTimeout(()=>{timers.delete(timer);
   res.setHeader('Content-Type','application/json');
   if(scenario==='invalid'){res.writeHead(401);res.end(JSON.stringify({code:'INVALID_TWO_FACTOR_COOKIE'}));return;}
   res.setHeader('Set-Cookie',['synthetic.session=example; Path=/; HttpOnly; SameSite=Lax','synthetic.challenge=; Path=/; Max-Age=0; HttpOnly']);res.end(JSON.stringify({user:{id:'synthetic'},status:true}));
  },delay);timers.add(timer);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const previous={STRAPI_URL:process.env.STRAPI_URL,SITE_URL:process.env.SITE_URL};
 process.env.STRAPI_URL=`http://127.0.0.1:${server.address().port}`;process.env.SITE_URL='http://127.0.0.1:3000';
 const request=(origin='http://127.0.0.1:3000')=>new Request('http://127.0.0.1:3000/api/staff/auth/two-factor/verify-totp',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({code:'012345'})});
 const context={params:Promise.resolve({path:['auth','two-factor','verify-totp']})};
 try{
  let result=await mod.exports.POST(request(),context);assert.equal(result.status,200);assert.equal(result.headers.getSetCookie().length,2);assert.equal(result.headers.get('Cache-Control'),'no-store');assert.equal(calls,1);
  scenario='invalid';result=await mod.exports.POST(request(),context);assert.equal(result.status,401);assert.equal((await result.json()).code,'INVALID_TWO_FACTOR_COOKIE');assert.equal(calls,2);
  result=await mod.exports.POST(request('https://untrusted.invalid'),context);assert.equal(result.status,403);assert.equal(calls,2);
  scenario='hang';result=await mod.exports.POST(request(),context);assert.equal(result.status,503);assert.equal((await result.json()).error.code,'STAFF_SERVICE_UNAVAILABLE');assert.equal(result.headers.getSetCookie().length,0);assert.equal(calls,3);
 }finally{for(const timer of timers)clearTimeout(timer);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));for(const[key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
