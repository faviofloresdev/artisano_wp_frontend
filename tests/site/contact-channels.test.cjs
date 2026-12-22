const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const{directChannel}=require('../helpers/load-typescript.cjs')('src/lib/contact-channels.ts');
function load(file){const resolved=path.resolve(file),m=new Module(resolved,module);m.filename=resolved;m.paths=module.paths;const native=m.require.bind(m);m.require=id=>{if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});if(id.startsWith('@/')||id.startsWith('./')){const stem=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(resolved),id);return load(stem+(fs.existsSync(stem+'.tsx')?'.tsx':'.ts'));}return native(id);};m._compile(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,resolved);return m.exports;}
const{ContactChannels}=load('src/components/site/contact-channels.tsx');
test('Phone builds a call link only from a supplied international number',()=>{
 assert.deepEqual(directChannel({title:'Teléfono',text:'+1 (202) 555-0100'}),{kind:'phone',number:'+1 (202) 555-0100',href:'tel:+12025550100'});
 for(const text of ['','2025550100','+1 call me','javascript:alert(1)','+123','+123456789012345678'])assert.equal(directChannel({title:'Phone',text}),null);
});
test('WhatsApp accepts a supplied number or official link, removes parameters and rejects mismatching destinations',()=>{
 for(const item of [{text:'+1 202 555 0100'},{url:'https://wa.me/12025550100?text=test'},{url:'https://api.whatsapp.com/send?phone=12025550100'}])assert.equal(directChannel({title:'WhatsApp',...item}).href,'https://wa.me/12025550100');
 for(const url of ['http://wa.me/12025550100','https://wa.me.evil.invalid/12025550100','https://user:password@wa.me/12025550100','javascript:alert(1)'])assert.equal(directChannel({title:'WhatsApp',url}),null);
 assert.equal(directChannel({title:'WhatsApp',text:'+1 202 555 0100',url:'https://wa.me/12025550199'}),null);
});
test('ES/EN cards show accessible actions without inventing contacts; generic editorial channels remain supported',()=>{
 for(const locale of ['es','en']){const html=renderToStaticMarkup(React.createElement(ContactChannels,{locale,items:[{title:'Phone',text:'+1 (202) 555-0100'},{title:'WhatsApp',text:'+1 (202) 555-0101'},{title:'Hours',text:'Test hours only'}]}));assert.match(html,/href="tel:\+12025550100"/);assert.match(html,/href="https:\/\/wa.me\/12025550101"/);assert.match(html,/target="_blank" rel="noopener noreferrer"/);assert.match(html,/aria-label="/);assert.match(html,/Test hours only/);}
 const empty=renderToStaticMarkup(React.createElement(ContactChannels,{locale:'es',items:[{title:'Teléfono',text:''},{title:'WhatsApp',text:''}]}));assert.equal(empty,'');
 const escaped=renderToStaticMarkup(React.createElement(ContactChannels,{locale:'es',items:[{title:'Hours',text:'<script>test</script>'}]}));assert.match(escaped,/&lt;script&gt;/);assert.doesNotMatch(escaped,/<script>/);
});
