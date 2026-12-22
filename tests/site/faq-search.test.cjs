const{test}=require('node:test'),assert=require('node:assert/strict'),load=require('../helpers/load-typescript.cjs');
const{filterFaq}=load('src/lib/faq-search.ts');
const groups=[{id:'general',label:'Productos y compras',title:'Productos',items:[{title:'¿Qué ingredientes lleva?',text:'Incluye maíz y queso.'},{title:'Storage',text:'Keep frozen before cooking.'}]},{id:'shipping',label:'Envíos y devoluciones',title:'Tu entrega',items:[{title:'¿Dónde entregan?',text:'En zonas habilitadas de Florida.'},{title:'¿Hay devoluciones?',text:'Consulta por un producto recibido con incidencias.'}]}];
test('Search includes titles, answers and category labels; ignores accents/case and requires every word',()=>{
 assert.equal(filterFaq(groups,' MAIZ   QUESO ')[0].items[0].title,'¿Qué ingredientes lleva?');assert.equal(filterFaq(groups,'frozen')[0].items[0].title,'Storage');assert.equal(filterFaq(groups,'envios')[0].items.length,2);assert.equal(filterFaq(groups,'Florida entrega')[0].id,'shipping');assert.equal(filterFaq(groups,'Florida queso').length,0);
});
test('Blank and no-match queries preserve source data and no content is invented',()=>{
 const before=JSON.stringify(groups);assert.equal(filterFaq(groups,'  ').reduce((n,g)=>n+g.items.length,0),4);assert.deepEqual(filterFaq(groups,'<script>'),[]);assert.deepEqual(filterFaq([],'shipping'),[]);assert.equal(JSON.stringify(groups),before);
});
