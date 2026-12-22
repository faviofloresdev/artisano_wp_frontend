'use client';
import {useRef} from 'react';
import styles from './authenticator-code.module.css';

export function AuthenticatorCode({value,onChange,label,locale,disabled=false}:{value:string;onChange:(value:string)=>void;label:string;locale:'es'|'en';disabled?:boolean}){
 const inputs=useRef<(HTMLInputElement|null)[]>([]);
 const digits=Array.from({length:6},(_,index)=>/^[0-9]$/.test(value[index]||'')?value[index]:'');
 const focus=(index:number)=>{inputs.current[index]?.focus({preventScroll:true});inputs.current[index]?.select();};
 const update=(next:string[])=>onChange(next.map(digit=>digit||' ').join('').trimEnd());
 const fill=(text:string,index:number)=>{
  const incoming=text.replace(/[^0-9]/g,'').slice(0,6);if(!incoming)return;
  const start=incoming.length===6?0:index,next=[...digits];
  for(let offset=0;offset<incoming.length&&start+offset<6;offset++)next[start+offset]=incoming[offset];
  update(next);focus(Math.min(start+incoming.length,5));
 };
 return <fieldset className={styles.group} disabled={disabled}><legend>{label}</legend><div className={styles.digits} data-authenticator-code>
  {digits.map((digit,index)=><input key={index} ref={element=>{inputs.current[index]=element;}} id={index===0?'staff-code':`staff-code-${index}`} name={`code-${index+1}`} className={styles.digit} type="text" inputMode="numeric" autoComplete={index===0?'one-time-code':'off'} required pattern="[0-9]" maxLength={6} value={digit} aria-label={`${label}: ${locale==='es'?`dígito ${index+1} de 6`:`digit ${index+1} of 6`}`} onFocus={event=>event.currentTarget.select()}
   onChange={event=>{if(!event.target.value){const next=[...digits];next[index]='';update(next);}else fill(event.target.value,index);}}
   onPaste={event=>{event.preventDefault();fill(event.clipboardData.getData('text'),index);}}
   onKeyDown={event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();focus(Math.max(0,Math.min(5,index+(event.key==='ArrowLeft'?-1:1))));}
    else if(event.key==='Backspace'||event.key==='Delete'){event.preventDefault();const next=[...digits],target=event.key==='Backspace'&&!digit?Math.max(0,index-1):index;next[target]='';update(next);focus(target);}
   }}/>) }
 </div></fieldset>;
}
