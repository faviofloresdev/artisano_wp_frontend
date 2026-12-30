const path=require('node:path'),{spawnSync}=require('node:child_process'),{seal,assertSealed}=require('./cloudflare-env.cjs');
const result=spawnSync(process.execPath,[path.resolve('node_modules/@opennextjs/cloudflare/dist/cli/index.js'),'build',...process.argv.slice(2)],{stdio:'inherit',env:process.env,windowsHide:true});
if(result.status!==0){process.exitCode=result.status||1;}else{
 try{seal(path.resolve('.open-next'));assertSealed(path.resolve('.open-next'));console.log('Worker sealed: environment values must come from Cloudflare bindings.');}
 catch{console.error('Worker security check failed; deployment is blocked. Private details omitted.');process.exitCode=1;}
}
