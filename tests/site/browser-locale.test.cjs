const {test}=require('node:test'),assert=require('node:assert/strict'),load=require('../helpers/load-typescript.cjs');
const {browserLocale}=load('src/lib/browser-locale.ts');
test('Entry language follows browser priority and regional variants',()=>{
 for(const [header,expected] of [
  ['en-US,en;q=0.9,es;q=0.8','en'],
  ['es-PE,es;q=0.9,en;q=0.8','es'],
  ['en;q=0.5,es-US;q=0.9','es'],
  ['fr-FR,es;q=0.8,en;q=0.7','es'],
  ['EN-us,es;q=0.5','en'],
  ['es;q=0.8,en;q=0.8','es'],
 ])assert.equal(browserLocale(header),expected,header);
});
test('Unsupported, absent and invalid preferences fall back to English',()=>{
 for(const header of [null,'','fr-FR,de;q=0.9','*','es;q=0','es;q=invalid','es;q=2','es;q=-1'])assert.equal(browserLocale(header),'en',String(header));
});
