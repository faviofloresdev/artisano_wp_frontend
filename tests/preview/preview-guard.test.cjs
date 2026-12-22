const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

test('PREVIEW-GUARD a configured demo cannot replace production catalog origins or images',async()=>{
 const previous={SITE_URL:process.env.SITE_URL,LOCAL_CATALOG_URL:process.env.LOCAL_CATALOG_URL};
 try {
  const {localCatalogPreview,previewProductImage,previewProductSecondaryImage}=await import(pathToFileURL(path.resolve('src/lib/local-preview.ts')).href);
  process.env.LOCAL_CATALOG_URL='http://host.docker.internal:4312/catalog/';
  for(const origin of ['https://artisano-wp-frontend.vercel.app','https://example.com','invalid','https://localhost.example.com']){
   process.env.SITE_URL=origin;assert.equal(localCatalogPreview(),false,origin);assert.equal(previewProductImage('00000000-0000-4000-8000-000000000001'),undefined);assert.equal(previewProductSecondaryImage('00000000-0000-4000-8000-000000000001'),undefined);
  }
  process.env.SITE_URL='http://127.0.0.1:3000';assert.equal(localCatalogPreview(),true);
  assert.equal(previewProductImage('00000000-0000-4000-8000-000000000001'),'/images/products/scenes/arepa-tradicional.jpeg');
  assert.equal(previewProductImage('real-product-id'),undefined);
  assert.equal(previewProductSecondaryImage('00000000-0000-4000-8000-000000000001'),'/images/products/arepa-tradicional.png');
  assert.equal(previewProductSecondaryImage('00000000-0000-4000-8000-000000000005'),undefined);
  delete process.env.LOCAL_CATALOG_URL;assert.equal(localCatalogPreview(),false);
 } finally {
  for(const [key,value]of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 }
});
