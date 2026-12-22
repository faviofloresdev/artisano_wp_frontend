import 'server-only';
import type{Offer}from'./purchase-types';
export async function purchaseOffers(productId:string,locale:'es'|'en'):Promise<Offer[]>{
 const origin=process.env.STRAPI_URL,secret=process.env.PURCHASE_BFF_SECRET;
 if(!origin||!secret)return[];
 try{const response=await fetch(new URL(`/api/v1/purchase/offers/${productId}?locale=${locale}`,origin),{headers:{'X-Purchase-Key':secret},cache:'no-store',signal:AbortSignal.timeout(5000)});if(!response.ok)return[];return(await response.json()).data;}catch{return[];}
}
