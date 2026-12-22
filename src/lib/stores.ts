import type {ContentItem,StoreProduct} from './web-content-shared';
export type StoreLocation={code:string;name:string;address:string;city:string;state:string;postalCode:string;hours:string;phone:string;latitude:number|null;longitude:number|null;isSample:boolean;retailerCode?:string;products?:StoreProduct[]};
export function storeLocations(items:ContentItem[]=[]):StoreLocation[]{
 const codes=new Set<string>();
 return items.flatMap(item=>{
  if(!item.code||codes.has(item.code)||!item.title||!item.address||!item.city||!item.state||!item.postalCode)return[];
  codes.add(item.code);
  const lat=item.latitude?.trim(),lng=item.longitude?.trim(),coordinates=!!lat&&!!lng&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lng))<=180;
  return[{code:item.code,name:item.title,address:item.address,city:item.city,state:item.state,postalCode:item.postalCode,hours:item.hours||'',phone:item.phone||'',latitude:coordinates?Number(lat):null,longitude:coordinates?Number(lng):null,isSample:item.isSample===true,...(item.retailerCode?{retailerCode:item.retailerCode}:{}),products:item.products||[]}];
 });
}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function filterStores(stores:StoreLocation[],query:string,retailer='all',product='all'){const terms=normalize(query).split(/\s+/).filter(Boolean);return stores.filter(store=>{if(retailer!=='all'&&store.retailerCode!==retailer)return false;if(product!=='all'&&!store.products?.some(p=>p.id===product))return false;const text=normalize([store.name,store.address,store.city,store.state,store.postalCode].join(' '));return terms.every(term=>text.includes(term));});}
export function storeDirections(store:StoreLocation){return 'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:[store.address,store.city,store.state,store.postalCode,'USA'].join(', ')});}
export function retailerProducts(stores:StoreLocation[],retailerCode:string){
 const products=new Map<string,StoreProduct>();
 for(const store of stores)if(store.retailerCode===retailerCode)for(const product of store.products||[])if(!products.has(product.id))products.set(product.id,product);
 return [...products.values()];
}
