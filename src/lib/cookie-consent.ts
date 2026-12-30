export const consentCookie='artisano_cookie_preferences';
export const consentLifetime=180*24*60*60;
export const consentEvent='artisano-consent-change';
export const settingsEvent='artisano-consent-settings';
export type CookieConsent={version:2;external:boolean;analytics:boolean;updatedAt:number};
let volatile:CookieConsent|null=null;

export function parseConsent(raw:string,now=Date.now()):CookieConsent|null{
 try{const v=JSON.parse(decodeURIComponent(raw));return [1,2].includes(v?.version)&&typeof v.external==='boolean'&&(v.version===1||typeof v.analytics==='boolean')&&Number.isFinite(v.updatedAt)&&v.updatedAt<=now&&now-v.updatedAt<consentLifetime*1000?{version:2,external:v.external,analytics:v.version===2&&v.analytics===true,updatedAt:v.updatedAt}:null;}catch{return null;}
}
export function readConsent():CookieConsent|null{
 if(typeof document==='undefined')return null;
 if(volatile)return volatile;
 try{const raw=document.cookie.split('; ').find(v=>v.startsWith(consentCookie+'='))?.slice(consentCookie.length+1);return raw?parseConsent(raw)||volatile:volatile;}catch{return volatile;}
}
export function saveConsent(external:boolean,analytics=false):boolean{
 const value:CookieConsent={version:2,external,analytics,updatedAt:Date.now()};let persisted=false;volatile=null;
 try{document.cookie=`${consentCookie}=${encodeURIComponent(JSON.stringify(value))}; Path=/; Max-Age=${consentLifetime}; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;const saved=readConsent();persisted=saved?.updatedAt===value.updatedAt&&saved.external===external&&saved.analytics===analytics;}catch{/* Private browsing may block storage. Keep a session-only choice. */}
 volatile=persisted?null:value;window.dispatchEvent(new Event(consentEvent));
 return persisted;
}
export function hasExternalConsent(){return readConsent()?.external===true;}
export function openCookieSettings(){window.dispatchEvent(new Event(settingsEvent));}
