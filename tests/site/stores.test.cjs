const{test}=require('node:test'),assert=require('node:assert/strict');
const{storeLocations,filterStores,storeDirections,retailerProducts}=require('../../src/lib/stores.ts');
const item={code:'miami',title:'Retail store',address:'123 Test Street',city:'Míami',state:'FL',postalCode:'33101',latitude:'25.7',longitude:'-80.1',phone:'',hours:''};
test('Retailer assortment deduplicates products across locations and excludes other chains and unknown assortments',()=>{
 const one={id:'one',name:'One',slug:'one'},two={id:'two',name:'Two',slug:'two'};
 const stores=storeLocations([{...item,code:'a',retailerCode:'key-food',products:[one,two]},{...item,code:'b',retailerCode:'key-food',products:[one]},{...item,code:'c',retailerCode:'other',products:[{id:'other',name:'Other',slug:'other'}]},{...item,code:'d',retailerCode:'pending'}]);
 assert.deepEqual(retailerProducts(stores,'key-food'),[one,two]);assert.deepEqual(retailerProducts(stores,'pending'),[]);assert.deepEqual(retailerProducts(stores,'missing'),[]);
});
test('Search normalizes accents and case and matches city/ZIP/name using all terms',()=>{
 const stores=storeLocations([item,{...item,code:'tampa',city:'Tampa',postalCode:'33602'}]);
 assert.equal(filterStores(stores,'  MIAMI 33101 ').length,1);assert.equal(filterStores(stores,'33602')[0].city,'Tampa');assert.equal(filterStores(stores,'retail store').length,2);assert.equal(filterStores(stores,'Orlando').length,0);assert.equal(filterStores(stores,'').length,2);
});
test('Missing coordinates keep a valid store searchable, malformed pairs are never placed on a map',()=>{
 const stores=storeLocations([{...item,latitude:'',longitude:''},{...item,code:'invalid',latitude:'NaN'},item,{...item,code:'incomplete',address:''}]);assert.equal(stores.length,2);assert.equal(stores[0].latitude,null);assert.equal(stores[1].latitude,null);
 assert.equal(storeLocations([item,item]).length,1);
});
test('Directions uses an encoded address and Google universal URL, with no arbitrary destination URL',()=>{
 const [store]=storeLocations([{...item,address:'1 Test Street & Second Avenue #3'}]);const url=new URL(storeDirections(store));assert.equal(url.origin,'https://www.google.com');assert.equal(url.pathname,'/maps/dir/');assert.equal(url.searchParams.get('api'),'1');assert.equal(url.searchParams.get('destination'),'1 Test Street & Second Avenue #3, Míami, FL, 33101, USA');
});

test('Product selection intersects chain and city; unknown assortments never imply all products',()=>{
 const products=[{id:'one',name:'One',slug:'one'},{id:'two',name:'Two',slug:'two'}];
 const stores=storeLocations([{...item,retailerCode:'key-food',products},{...item,code:'other',city:'Tampa',retailerCode:'key-food',products:[products[0]]},{...item,code:'unknown',retailerCode:'seed-to-table'}]);
 assert.equal(filterStores(stores,'Miami','key-food','one').length,1);assert.equal(filterStores(stores,'','key-food','two').length,1);assert.equal(filterStores(stores,'','seed-to-table','one').length,0);assert.equal(filterStores(stores,'','all','withdrawn').length,0);
});
