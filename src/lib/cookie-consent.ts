export const consentCookie='artisano_cookie_preferences';
export const consentLifetime=180*24*60*60;
export const consentEvent='artisano-consent-change';
export const settingsEvent='artisano-consent-settings';
export type CookieConsent={version:1;external:boolean;updatedAt:number};
let volatile:CookieConsent|null=null;

export function parseConsent(raw:string,now=Date.now()):CookieConsent|null{
 try{const v=JSON.parse(decodeURIComponent(raw));return v?.version===1&&typeof v.external==='boolean'&&Number.isFinite(v.updatedAt)&&v.updatedAt<=now&&now-v.updatedAt<consentLifetime*1000?{version:1,external:v.external,updatedAt:v.updatedAt}:null;}catch{return null;}
}
export function readConsent():CookieConsent|null{
 if(typeof document==='undefined')return null;
 try{const raw=document.cookie.split('; ').find(v=>v.startsWith(consentCookie+'='))?.slice(consentCookie.length+1);return raw?parseConsent(raw)||volatile:volatile;}catch{return volatile;}
}
export function saveConsent(external:boolean):boolean{
 const value:CookieConsent={version:1,external,updatedAt:Date.now()};let persisted=false;
 try{document.cookie=`${consentCookie}=${encodeURIComponent(JSON.stringify(value))}; Path=/; Max-Age=${consentLifetime}; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;persisted=readConsent()?.updatedAt===value.updatedAt;}catch{/* Private browsing may block storage. Keep a session-only choice. */}
 volatile=persisted?null:value;window.dispatchEvent(new Event(consentEvent));
 return persisted;
}
export function hasExternalConsent(){return readConsent()?.external===true;}
export function openCookieSettings(){window.dispatchEvent(new Event(settingsEvent));}
