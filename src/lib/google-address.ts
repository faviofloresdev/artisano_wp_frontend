import{hasExternalConsent}from'./cookie-consent';
export type AddressComponent = {longText?:string;shortText?:string;types:string[]};
export type DeliveryAddress = {street:string;line2:string;city:string;state:string;postalCode:string;country:string};

export function deliveryAddress(components:AddressComponent[]):DeliveryAddress {
 const long=(type:string)=>components.find(c=>c.types.includes(type))?.longText||'';
 const short=(type:string)=>components.find(c=>c.types.includes(type))?.shortText||'';
 return {
  street:[long('street_number'),long('route')].filter(Boolean).join(' ')||long('street_address'),
  line2:long('subpremise'),
  city:long('locality')||long('sublocality_level_1')||long('postal_town'),
  state:short('administrative_area_level_1'),postalCode:long('postal_code'),country:short('country'),
 };
}

export type GooglePlace = {addressComponents?:AddressComponent[];fetchFields:(options:{fields:string[]})=>Promise<unknown>};
export type PlacesLibrary = {PlaceAutocompleteElement:new(options:{includedRegionCodes:string[];includedPrimaryTypes:string[];requestedLanguage:string;requestedRegion:string;placeholder:string})=>HTMLElement & {disabled:boolean}};
type MapsWindow = Window & {google?:{maps:{importLibrary:(name:string)=>Promise<unknown>}};artisanoMapsReady?:()=>void;gm_authFailure?:()=>void};
let loading:Promise<void>|undefined;

// Single loader across React mounts. The browser key is intentionally public and must be referrer restricted.
export async function loadGoogleLibrary<T>(key:string,library:string):Promise<T>{
 if(!hasExternalConsent())throw Error('MAPS_CONSENT_REQUIRED');
 const browser=window as MapsWindow;
 if(!browser.google?.maps.importLibrary&&!loading)loading=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.dataset.artisanoMaps='true';
  const timer=setTimeout(()=>fail(),15000);
  const fail=()=>{clearTimeout(timer);script.remove();delete browser.artisanoMapsReady;loading=undefined;reject(Error('MAPS_UNAVAILABLE'));};
  browser.artisanoMapsReady=()=>{
   clearTimeout(timer);delete browser.artisanoMapsReady;
   const maps=browser.google?.maps;
   if(!maps){fail();return;}
   resolve();
  };
  script.async=true;script.onerror=fail;
  const previousAuthFailure=browser.gm_authFailure;
  browser.gm_authFailure=()=>{previousAuthFailure?.();window.dispatchEvent(new Event('artisano-maps-error'));};
  script.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({key,v:'quarterly',loading:'async',libraries:library,callback:'artisanoMapsReady'});
  document.head.append(script);
 });
 if(loading)await loading;
 if(!hasExternalConsent())throw Error('MAPS_CONSENT_REQUIRED');
 if(!browser.google?.maps.importLibrary)throw Error('MAPS_UNAVAILABLE');
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([browser.google.maps.importLibrary(library) as Promise<T>,new Promise<T>((_,reject)=>{timer=setTimeout(()=>reject(Error('MAPS_UNAVAILABLE')),15000);})]);}
 finally{clearTimeout(timer);}
}
export const loadPlaces=(key:string)=>loadGoogleLibrary<PlacesLibrary>(key,'places');
