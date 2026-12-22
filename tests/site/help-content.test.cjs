const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(file){const resolved=path.resolve(file),m=new Module(resolved,module);m.filename=resolved;m.paths=module.paths;const native=m.require.bind(m);m.require=id=>{if(id==='next/link')return props=>React.createElement('a',props);if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});if(id.startsWith('@/')||id.startsWith('./')){const stem=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(resolved),id);return load(stem+(fs.existsSync(stem+'.tsx')?'.tsx':'.ts'));}return native(id);};m._compile(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,resolved);return m.exports;}
const{HelpPage}=load('src/components/site/help-page.tsx'),render=cms=>renderToStaticMarkup(React.createElement(HelpPage,{locale:'es',cms}));
const faq={enabled:true,title:'Ayuda publicada',items:[{title:'Pregunta general',text:'Respuesta general'}]},shipping={enabled:true,title:'Entrega publicada',items:[{title:'Cobertura publicada',text:'Información publicada de Florida'}]};
test('FAQ joins both published groups with native SSR answers; CMS strings are escaped',()=>{
 const html=render({data:{faq,shipping},managedKeys:['faq','shipping']});assert.match(html,/id="general"/);assert.match(html,/id="shipping"/);assert.match(html,/Respuesta general/);assert.match(html,/Información publicada de Florida/);
 const escaped=render({data:{faq:{...faq,items:[{title:'<script>Title</script>',text:'<script>Body</script>'}]}},managedKeys:['faq','shipping']});assert.match(escaped,/&lt;script&gt;/);assert.doesNotMatch(escaped,/<script>/);
});
test('Withdrawing either group does not hide the other or resurrect its private content',()=>{
 const onlyShipping=render({data:{shipping},managedKeys:['faq','shipping']});assert.match(onlyShipping,/Cobertura publicada/);assert.doesNotMatch(onlyShipping,/Respuesta general|id="general"/);
 const onlyGeneral=render({data:{faq,shipping:{...shipping,enabled:false}},managedKeys:['faq','shipping']});assert.match(onlyGeneral,/Respuesta general/);assert.doesNotMatch(onlyGeneral,/Cobertura publicada|id="shipping"/);
});
test('Both withdrawn groups and unavailable CMS never invent answers',()=>{
 const withdrawn=render({data:{},managedKeys:['faq','shipping']});assert.doesNotMatch(withdrawn,/<details|data-faq-search/);
 const unavailable=render(undefined);assert.doesNotMatch(unavailable,/<details/);assert.match(unavailable,/data-faq-empty/);
});
