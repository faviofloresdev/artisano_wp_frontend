type Captcha={ready:(callback:()=>void)=>void;execute:(key:string,options:{action:string})=>Promise<string>};
declare global{interface Window{grecaptcha?:Captcha}}
let pending:Promise<Captcha>|undefined,loadedKey='';
export async function prepareContactCaptcha(key:string):Promise<Captcha>{
 if(!key)throw Error('CONTACT_NOT_CONFIGURED');
 if(loadedKey&&loadedKey!==key)throw Error('CONTACT_VERIFICATION_FAILED');
 if(!pending){loadedKey=key;pending=new Promise<Captcha>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://www.google.com/recaptcha/api.js?render='+encodeURIComponent(key);script.async=true;script.dataset.artisanoCaptcha='true';
  let settled=false;const timeout=setTimeout(()=>fail(),10000);
  function fail(){if(settled)return;settled=true;clearTimeout(timeout);script.remove();pending=undefined;loadedKey='';reject(Error('CONTACT_VERIFICATION_FAILED'));}
  script.onerror=fail;script.onload=()=>{if(!window.grecaptcha){fail();return;}window.grecaptcha.ready(()=>{if(settled)return;settled=true;clearTimeout(timeout);resolve(window.grecaptcha!);});};document.head.append(script);
 });}
 return pending;
}
export async function executeContactCaptcha(key:string):Promise<string>{
 return executeActionCaptcha(key,'contact');
}
export async function executeNewsletterCaptcha(key:string):Promise<string>{
 return executeActionCaptcha(key,'newsletter');
}
async function executeActionCaptcha(key:string,action:string):Promise<string>{
 const api=await prepareContactCaptcha(key);
 return new Promise<string>((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('CONTACT_VERIFICATION_FAILED')),10000);api.execute(key,{action}).then(token=>{clearTimeout(timeout);if(!token)reject(Error('CONTACT_VERIFICATION_FAILED'));else resolve(token);},()=>{clearTimeout(timeout);reject(Error('CONTACT_VERIFICATION_FAILED'));});});
}
