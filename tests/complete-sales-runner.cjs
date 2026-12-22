// Run from any directory with Node 24. All generated files remain in root/tmp.
const path=require('node:path'),fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),{randomUUID,randomBytes}=require('node:crypto');
const front=path.resolve(__dirname,'..'),root=path.resolve(front,'../..'),back=path.resolve(front,'../artisanobites_wp_backend'),out=path.join(root,'tmp','complete-sales-'+Date.now()),copy=path.join(out,'frontend');
fs.mkdirSync(copy,{recursive:true});
const children=[];let dbName;const node=process.execPath;
function launch(command,args,cwd,env,label,ipc=false){const log=fs.openSync(path.join(out,label+'.log'),'a');const child=spawn(command,args,{cwd,env,windowsHide:true,stdio:ipc?['ignore',log,log,'ipc']:['ignore',log,log]});children.push(child);return child;}
async function wait(url,child,ms=150000){const end=Date.now()+ms;while(Date.now()<end){if(child.exitCode!==null)throw Error('Helper stopped: '+path.basename(url));try{const r=await fetch(url,{signal:AbortSignal.timeout(2000)});if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,1000));}throw Error('Readiness timeout: '+url);}
async function stop(child){if(child.exitCode===null){if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});else child.kill('SIGTERM');}}
(async()=>{
 process.loadEnvFile(path.join(back,'.env'));
 dbName='artisano_e2e_'+Date.now()+'_test';
 const {Client}=require(path.join(back,'node_modules/pg'));
 const pg={host:'127.0.0.1',port:15432,user:process.env.DATABASE_USERNAME,password:process.env.DATABASE_PASSWORD};
 const admin=new Client({...pg,database:'postgres'});await admin.connect();await admin.query('CREATE DATABASE '+dbName);await admin.end();
 for(const name of ['src','public','package.json','package-lock.json','next.config.ts','postcss.config.mjs','tsconfig.json','next-env.d.ts'])fs.cpSync(path.join(front,name),path.join(copy,name),{recursive:true});
 fs.symlinkSync(path.join(front,'node_modules'),path.join(copy,'node_modules'),'junction');
 // The isolated copy may resolve fonts/images locally. No secret .env is copied.
 const env={...process.env,NODE_ENV:'test',DATABASE_HOST:'127.0.0.1',DATABASE_PORT:'15432',DATABASE_NAME:dbName,HOST:'127.0.0.1',PORT:'18339',STRAPI_SERVE_ADMIN:'false',STRAPI_TELEMETRY_DISABLED:'true',PURCHASE_TEST_MODE:'true',PURCHASE_BFF_SECRET:randomBytes(48).toString('base64url'),STAFF_AUTH_SECRET:randomBytes(48).toString('base64url'),STAFF_AUTH_BASE_URL:'http://127.0.0.1:3100',PURCHASE_PAYMENT_PROVIDER:'stripe',STRIPE_SECRET_KEY:'sk_test_synthetic',STRIPE_WEBHOOK_SECRET:'whsec_synthetic',STRIPE_PROVIDER_SIMULATION:'true',STRIPE_API_BASE:'http://127.0.0.1:4368/',ORDER_EMAIL_DELIVERY:'off',SHIPPING_LABELS_ENABLED:'false',UPS_LABELS_ENABLED:'false',USPS_LABELS_ENABLED:'false',SHIPPING_LABEL_WORKER_DISABLED:'true',ORDER_EMAIL_WORKER_DISABLED:'true',RESEND_API_KEY:'',RECAPTCHA_SECRET_KEY:''};
 const provider=launch('postman',['simulation','run','postman/simulations/stripe.sim.yaml','--port','4368','--no-history'],back,env,'provider');
 await wait('http://127.0.0.1:4368/v1/__test/state',provider);
 const backend=launch(node,['tests/helpers/complete-sale-server.cjs'],back,env,'backend',true);
 const fixture=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Backend fixture timeout')),180000);backend.once('message',m=>{clearTimeout(timer);resolve(m.fixture);});backend.once('exit',()=>{clearTimeout(timer);reject(Error('Backend fixture failed; see backend.log'));});});
 const frontend=launch(node,[path.join(front,'node_modules/next/dist/bin/next'),'dev','--webpack','--port','3100','--hostname','127.0.0.1'],copy,{...env,NODE_ENV:'development',STRAPI_URL:'http://127.0.0.1:18339',CMS_URL:'http://127.0.0.1:18339',SITE_URL:'http://127.0.0.1:3100',LOCAL_CATALOG_URL:'',NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:'pk_test_synthetic',NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:'',NEXT_PUBLIC_RECAPTCHA_SITE_KEY:'',NEXT_TELEMETRY_DISABLED:'1'},'frontend');
 await wait('http://127.0.0.1:3100/admin',frontend);
 const db=new Client({...pg,database:dbName});await db.connect();
 try{const report=await require('./flows/complete-sales.cjs')({fixture,db,out});fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({database:dbName,payment:'self-authored Stripe HTTP/UI model; no real card processing',...report},null,2));console.log(JSON.stringify({result:'PASS',out,...report}));}finally{await db.end();}
})().catch(e=>{console.error(e.stack);console.error('Evidence: '+out);process.exitCode=1;}).finally(async()=>{for(const child of children.reverse())await stop(child);console.log('Isolated helpers stopped. Test database retained for review: '+(dbName||'not created'));});
