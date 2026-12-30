type Options={sitekey:string;action:string;language:string;theme:'light';size:'flexible'|'compact';execution:'execute';appearance:'interaction-only';retry:'never';'response-field':false;callback:(token:string)=>void;'error-callback':()=>void;'expired-callback':()=>void;'timeout-callback':()=>void};
type Turnstile={render:(element:HTMLElement,options:Options)=>string;execute:(id:string)=>void;reset:(id:string)=>void;remove:(id:string)=>void};
declare global{interface Window{turnstile?:Turnstile}}
let pending:Promise<Turnstile>|undefined;
export function prepareTurnstile():Promise<Turnstile>{
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.artisanoTurnstile='true';
  let settled=false;
  const timeout=setTimeout(fail,10000);
  function fail(){if(settled)return;settled=true;clearTimeout(timeout);script.remove();pending=undefined;reject(Error('CONTACT_VERIFICATION_FAILED'));}
  script.onerror=fail;script.onload=()=>{if(!window.turnstile){fail();return;}settled=true;clearTimeout(timeout);resolve(window.turnstile);};document.head.append(script);
 });
 return pending;
}
export function createTurnstileChallenge(element:HTMLElement,key:string,action:'contact'|'newsletter',locale:'es'|'en'){
 let widget:string|undefined,api:Turnstile|undefined,initializing:Promise<void>|undefined,destroyed=false;
 let current:{resolve:(token:string)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}|undefined;
 const finish=(token?:string)=>{const request=current;if(!request)return;current=undefined;clearTimeout(request.timer);if(token&&token.length<=2048)request.resolve(token);else request.reject(Error('CONTACT_VERIFICATION_FAILED'));};
 const prepare=()=>{
  if(destroyed||!key)return Promise.reject(Error('CONTACT_NOT_CONFIGURED'));
  initializing??=prepareTurnstile().then(sdk=>{
   if(destroyed)throw Error('CONTACT_VERIFICATION_FAILED');api=sdk;
   widget=sdk.render(element,{sitekey:key,action,language:locale,theme:'light',size:element.clientWidth>0&&element.clientWidth<300?'compact':'flexible',execution:'execute',appearance:'interaction-only',retry:'never','response-field':false,callback:token=>finish(token),'error-callback':()=>finish(),'expired-callback':()=>finish(),'timeout-callback':()=>finish()});
  }).catch(error=>{initializing=undefined;throw error;});
  return initializing;
 };
 return{prepare,async execute(){
  await prepare();if(destroyed||!api||widget===undefined||current)throw Error('CONTACT_VERIFICATION_FAILED');
  return new Promise<string>((resolve,reject)=>{
   current={resolve,reject,timer:setTimeout(()=>finish(),90000)};
   try{api!.reset(widget!);api!.execute(widget!);}catch{finish();}
  });
 },destroy(){destroyed=true;finish();if(api&&widget!==undefined)api.remove(widget);}};
}
