const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
// Render the real server component with its real content selection logic; browser-only motion is tested separately.
const root=path.resolve('src');
function load(file){
 const resolved=path.resolve(root,file),m=new Module(resolved,module);m.filename=resolved;m.paths=module.paths;
 const native=m.require.bind(m);m.require=id=>{
  if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});
  if(id==='next/image')return({fill,priority,unoptimized,...props})=>React.createElement('img',props);
  if(id==='next/link')return props=>React.createElement('a',props);
  if(id==='./section-reveal')return{SectionReveal:()=>null};
  if(id.startsWith('@/'))return load(id.slice(2)+'.ts');
  if(id.startsWith('./'))return load(path.relative(root,path.resolve(path.dirname(resolved),id))+'.tsx');
  return native(id);
 };
 m._compile(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,resolved);return m.exports;
}
const{AboutPage}=load('components/site/about-page.tsx');
const render=cms=>renderToStaticMarkup(React.createElement(AboutPage,{locale:'es',cms}));
test('An unpublished or disabled About page never resurrects fallback marketing content',()=>{
 for(const cms of [{data:{},managedKeys:['about']},{data:{about:{enabled:false,title:'Withdrawn'}},managedKeys:['about']}]){
  const html=render(cms);assert.match(html,/Nosotros/);assert.doesNotMatch(html,/data-about-page|Withdrawn|Descubre nuestros productos/);
 }
});
test('CMS empty blocks stay empty and custom text is escaped',()=>{
 const html=render({data:{about:{enabled:true,title:'CMS <script>alert(1)</script>',text:'Custom editorial text',items:[]}},managedKeys:['about']});
 assert.match(html,/CMS &lt;script&gt;/);assert.match(html,/Custom editorial text/);assert.doesNotMatch(html,/<script>|<article|El sabor empieza en la receta/);
});
test('An unavailable CMS retains the basic bilingual page content',()=>{
 const html=render(undefined);assert.match(html,/Conoce ARTISANO/);assert.match(html,/Ingredientes que conoces/);assert.match(html,/data-about-section="story"/);
});

test('Agreed five blocks preserve order and skip unfinished people without shifting ingredients',()=>{
 const items=[{title:'Historia',text:'Relato confirmado'},{title:'Tradición',text:'Recetas'},{title:'Trayectoria',text:'Key Food'},{title:'Personas',text:''},{title:'Ingredientes',text:'Información por producto'}];
 const html=render({data:{about:{enabled:true,title:'Nosotros',items}},managedKeys:['about']});
 const order=[...html.matchAll(/data-about-section="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(order,['story','tradition','journey','ingredients']);assert.doesNotMatch(html,/id="about-people"|>Personas</);assert.match(html,/href="\/es\/ingredientes"/);
 items[3]={title:'Equipo autorizado',text:'Historia del equipo confirmada',imageUrl:'/images/aboutUs/authorized-team.jpg',imageAlt:'Equipo ARTISANO'};
 const complete=render({data:{about:{enabled:true,title:'Nosotros',items}},managedKeys:['about']});
 assert.deepEqual([...complete.matchAll(/data-about-section="([^"]+)"/g)].map(m=>m[1]),['story','tradition','journey','people','ingredients']);
 assert.match(complete,/data-about-layout="people"/);assert.match(complete,/Equipo autorizado/);assert.match(complete,/about-people/);
});
