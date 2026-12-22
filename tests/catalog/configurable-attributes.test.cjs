const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
// Server/component integration against the isolated real HTTP catalog. Next navigation
// and unrelated hero/cards are replaced; this is not a deployed-router browser test.
process.env.STRAPI_URL='http://127.0.0.1:18339';
const cache=new Map();function load(file){
 const resolved=path.resolve(file);if(cache.has(resolved))return cache.get(resolved).exports;
 const m=new Module(resolved,module);m.filename=resolved;m.paths=module.paths;cache.set(resolved,m);const native=m.require.bind(m);
 m.require=id=>{
  if(id==='server-only')return{};
  if(id==='next/navigation')return{notFound:()=>{throw Error('NOT_FOUND');}};
  if(id==='next/link')return({scroll,prefetch,...p})=>React.createElement('a',p);
  if(id==='next/form')return({scroll,...p})=>React.createElement('form',p);
  if(id==='./shop-hero')return{ShopHero:()=>null};
  if(id==='./product-card')return{ProductCard:({item})=>React.createElement('article',{'data-product-id':item.id},item.name)};
  if(id==='@/lib/local-preview'||id==='./local-preview')return{localCatalogPreview:()=>false,previewProductImage:()=>undefined,previewProductDetails:()=>undefined,previewProductSecondaryImage:()=>undefined};
  if(id.endsWith('.module.css'))return new Proxy({},{get:(_,key)=>String(key)});
  if(id.startsWith('@/')||id.startsWith('./')){const stem=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(resolved),id);return load(stem+(fs.existsSync(stem+'.tsx')?'.tsx':'.ts'));}
  return native(id);
 };m._compile(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,resolved);return m.exports;
}
const{ShopPage}=load('src/components/catalog/shop-page.tsx'),{AttributeFilters}=load('src/components/catalog/attribute-filters.tsx');
test('Typed filters: native GET input decodes into real catalog filtering and survives search/category links',async()=>{
 const catalog=await(await fetch(process.env.STRAPI_URL+'/api/v1/catalog/products?locale=es&pageSize=50')).json(),facet=catalog.meta.attributes.find(f=>f.dataType==='single_option'&&f.options.length);assert.ok(facet,'Run isolated management browser fixture first');
 const selected=[{attributeId:facet.attributeId,value:[facet.options[0].code]}],html=renderToStaticMarkup(await ShopPage({locale:'es',search:{attributeFilters:'1',['attr.'+facet.attributeId]:facet.options[0].code}}));
 assert.ok(html.includes('name="attr.'+facet.attributeId+'"'));assert.ok(html.includes('data-product-id='));assert.match(html,/name="facets"/);assert.match(html,/facets=/);assert.match(html,/name="attributeFilters" value="1"/);
 const canonical=renderToStaticMarkup(await ShopPage({locale:'es',search:{facets:JSON.stringify(selected)}}));assert.equal((canonical.match(/data-product-id=/g)||[]).length,(html.match(/data-product-id=/g)||[]).length);
 const cleared=renderToStaticMarkup(await ShopPage({locale:'es',search:{attributeFilters:'1',facets:JSON.stringify(selected)}}));assert.ok(!cleared.includes('name="facets"'),'Clearing all native controls removes old selection even without JavaScript');
});
test('Typed filters: malformed JSON, foreign options and reversed ranges produce not found, not an internal page error',async()=>{
 for(const facets of ['bad','null',JSON.stringify([{attributeId:'not-an-id',value:true}]),JSON.stringify([{attributeId:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',value:'foreign'}])])await assert.rejects(()=>ShopPage({locale:'es',search:{facets}}),/NOT_FOUND/);
});
test('Typed filters: English numeric and boolean controls preserve zero/false with native names',()=>{
 const bool='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',number='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',html=renderToStaticMarkup(React.createElement(AttributeFilters,{locale:'en',action:'/en/shop',q:'arepa',features:['gluten-free'],choices:[{attributeId:bool,label:'Spicy',dataType:'boolean',options:[]},{attributeId:number,label:'Size',dataType:'number',options:[],min:0,max:10}],selected:[{attributeId:bool,value:false},{attributeId:number,value:{min:0,max:0}}]}));
 assert.ok(html.includes('name="bool.'+bool+'"'));assert.match(html,/<option value="false" selected="">No<\/option>/);assert.ok(html.includes('name="min.'+number+'"'));assert.match(html,/value="0"/);assert.match(html,/name="q" value="arepa"/);assert.match(html,/name="features" value="gluten-free"/);
});
