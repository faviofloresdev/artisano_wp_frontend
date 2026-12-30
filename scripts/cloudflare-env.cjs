const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const modes=['production','development','test'];
const manifestName='cloudflare/env-sealed.json';
function defaults(root){
 const text=fs.readFileSync(path.join(root,'cloudflare/next-env.mjs'),'utf8'),found={};
 for(const line of text.trim().split(/\r?\n/)){
  const match=/^export const (production|development|test) = (\{.*\});$/.exec(line.trim());
  if(!match||found[match[1]])throw Error('Unexpected OpenNext environment format; refusing deployment.');
  const value=JSON.parse(match[2]);if(!value||Array.isArray(value))throw Error('Invalid OpenNext environment defaults.');found[match[1]]=value;
 }
 if(Object.keys(found).length!==3)throw Error('Incomplete OpenNext environment defaults.');return found;
}
function files(root){const list=[];function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name),relative=path.relative(root,file).replaceAll('\\','/');if(entry.isDirectory())walk(file);else if(entry.isFile()&&relative!==manifestName&&(/\.(?:js|mjs|cjs|json|map)$/.test(entry.name)||entry.name.startsWith('.env')))list.push(relative);}}walk(root);return list.sort();}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function seal(root){
 const values=defaults(root),publicKeys=new Set(['TURNSTILE_SITE_KEY','GOOGLE_MAPS_BROWSER_KEY']);
 const privateValues=[...Object.values(values),process.env].flatMap(v=>Object.entries(v).filter(([key,value])=>!key.startsWith('NEXT_PUBLIC_')&&!publicKeys.has(key)&&/SECRET|PASSWORD|PRIVATE|TOKEN|(?:^|_)KEYS?$/.test(key)&&typeof value==='string'&&value.length>=24).map(([,v])=>Buffer.from(v)));
 fs.rmSync(path.join(root,manifestName),{force:true});
 // OpenNext otherwise packages every .env.local value as runtime defaults.
 fs.writeFileSync(path.join(root,'cloudflare/next-env.mjs'),modes.map(mode=>`export const ${mode} = {};\n`).join(''));
 const hashes={};
 for(const relative of files(root)){
  if(path.basename(relative).startsWith('.env'))throw Error('Environment file found in Worker output; refusing deployment.');
  const bytes=fs.readFileSync(path.join(root,relative));
  if(privateValues.some(value=>bytes.includes(value)))throw Error('Private environment value found in Worker output; refusing deployment.');
  hashes[relative]=digest(bytes);
 }
 fs.writeFileSync(path.join(root,manifestName),JSON.stringify({version:1,hashes}));
}
function assertSealed(root){
 if(Object.values(defaults(root)).some(value=>Object.keys(value).length))throw Error('Worker contains environment defaults; run npm run build:cloudflare.');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,manifestName),'utf8')),actual=files(root);
 if(manifest.version!==1||JSON.stringify(actual)!==JSON.stringify(Object.keys(manifest.hashes).sort()))throw Error('Worker sealing manifest does not match output.');
 for(const file of actual)if(digest(fs.readFileSync(path.join(root,file)))!==manifest.hashes[file])throw Error('Worker changed after security checks; rebuild before deployment.');
}
module.exports={seal,assertSealed};
if(require.main===module){try{assertSealed(path.resolve('.open-next'));console.log('Worker environment security check passed.');}catch{console.error('Worker environment check failed. Run npm run build:cloudflare before deployment.');process.exitCode=1;}}
