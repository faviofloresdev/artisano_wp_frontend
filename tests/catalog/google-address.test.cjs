const {test}=require('node:test'),assert=require('node:assert/strict');
const {deliveryAddress}=require('../helpers/load-typescript.cjs')('src/lib/google-address.ts');
const c=(type,longText,shortText=longText)=>({types:[type],longText,shortText});
test('Google address preserves state coverage, apartment and five digit ZIP',()=>{
 assert.deepEqual(deliveryAddress([c('street_number','123'),c('route','Example Street'),c('subpremise','4B'),c('locality','Miami'),c('administrative_area_level_1','Florida','FL'),c('postal_code','33101'),c('postal_code_suffix','1234'),c('country','United States','US')]),{street:'123 Example Street',line2:'4B',city:'Miami',state:'FL',postalCode:'33101',country:'US'});
 assert.equal(deliveryAddress([c('administrative_area_level_1','California','CA')]).state,'CA');
});
test('Incomplete selections cannot reuse components from an earlier address',()=>{
 assert.deepEqual(deliveryAddress([c('route','Unknown Road')]),{street:'Unknown Road',line2:'',city:'',state:'',postalCode:'',country:''});
 assert.equal(deliveryAddress([c('sublocality_level_1','Brooklyn')]).city,'Brooklyn');
});
