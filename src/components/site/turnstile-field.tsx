'use client';
import {forwardRef,useEffect,useImperativeHandle,useRef} from 'react';
import {createTurnstileChallenge} from '@/lib/turnstile';

export type TurnstileHandle={execute:()=>Promise<string>};
export const TurnstileField=forwardRef<TurnstileHandle,{siteKey:string;action:'contact'|'newsletter';locale:'es'|'en'}>(function TurnstileField({siteKey,action,locale},ref){
 const container=useRef<HTMLDivElement>(null),challenge=useRef<ReturnType<typeof createTurnstileChallenge>|null>(null);
 useEffect(()=>{
  if(!container.current)return;
  const instance=createTurnstileChallenge(container.current,siteKey,action,locale);challenge.current=instance;
  void instance.prepare().catch(()=>{});
  return()=>{instance.destroy();if(challenge.current===instance)challenge.current=null;};
 },[siteKey,action,locale]);
 useImperativeHandle(ref,()=>({execute:()=>challenge.current?.execute()??Promise.reject(Error('CONTACT_NOT_CONFIGURED'))}),[]);
 return <div ref={container} data-turnstile-action={action} aria-label={locale==='es'?'Verificación de seguridad':'Security verification'} style={{width:'100%',minWidth:0,gridColumn:'1 / -1'}}/>;
});
