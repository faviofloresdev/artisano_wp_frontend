'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {BrandLogo} from '@/components/site/brand-logo';
import styles from './password-recovery.module.css';

export function PasswordRecovery({locale,reset=false}:{locale:'es'|'en';reset?:boolean}){
 const es=locale==='es',copy=(a:string,b:string)=>es?a:b;
 const[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[token,setToken]=useState<string|null>(null),[ready,setReady]=useState(!reset),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');
 const initialized=useRef(false),lock=useRef(false);
 useEffect(()=>{
  document.documentElement.lang=locale;if(!reset)return;
  const read=()=>{const fragment=new URLSearchParams(window.location.hash.slice(1)),value=fragment.get('token');window.history.replaceState(null,'',window.location.pathname+'?lang='+locale);setToken(value&&/^[A-Za-z0-9_-]{43}$/.test(value)?value:null);setReady(true);setDone(false);setError('');};
  if(!initialized.current){initialized.current=true;read();}
  window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);
 },[reset,locale]);
 async function submit(){
  if(lock.current)return;
  if(reset&&password!==confirm){setError(copy('Las contraseñas no coinciden.','Passwords do not match.'));return;}
  lock.current=true;setBusy(true);setError('');
  try{
   const response=await fetch('/api/staff/password/'+(reset?'reset':'request'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(reset?{token,password}:{email,locale}),cache:'no-store',signal:AbortSignal.timeout(15000)});
   const body=await response.json();
   if(!response.ok){const code=body.error?.code;setError(response.status===429?copy('Demasiados intentos. Espera un minuto antes de volver a intentar.','Too many attempts. Wait a minute before trying again.'):code==='STAFF_LINK_INVALID'?copy('El enlace venció o ya fue utilizado. Solicita uno nuevo.','This link expired or was already used. Request a new one.'):code==='STAFF_PASSWORD_INVALID'?copy('Usa entre 12 y 128 caracteres para tu contraseña.','Use between 12 and 128 characters for your password.'):copy('No pudimos completar la solicitud. Inténtalo nuevamente.','We could not complete your request. Please try again.'));return;}
   setDone(true);setPassword('');setConfirm('');setToken(null);
  }catch{setError(copy('No hay conexión con el servicio. Puedes volver a intentar.','Cannot connect to the service. Please try again.'));}
  finally{setBusy(false);lock.current=false;}
 }
 const invalid=reset&&ready&&!token&&!done;
 return <main className={styles.page}><section className={styles.card}>
  <BrandLogo className={styles.logo}/>
  <h1>{reset?copy('Define tu contraseña','Set your password'):copy('Recuperar contraseña','Recover password')}</h1>
  {done?<div role="status"><p>{reset?copy('Tu contraseña se guardó. Inicia sesión y verifica tu acceso con el autenticador.','Your password was saved. Sign in and verify access with your authenticator.'):copy('Si el correo tiene un acceso activo, recibirás un enlace para definir tu contraseña. Revisa también tu carpeta de spam.','If this email has active access, you will receive a link to set your password. Please also check your spam folder.')}</p></div>:invalid?<p role="alert">{copy('El enlace no es válido. Solicita uno nuevo para continuar.','This link is invalid. Request a new one to continue.')}</p>:<>
   <p>{reset?copy('Usa entre 12 y 128 caracteres. El enlace funciona una sola vez.','Use between 12 and 128 characters. This link works once.'):copy('Introduce el correo con el que ingresas al panel de ARTISANO.','Enter the email you use to sign in to the ARTISANO panel.')}</p>
   <form onSubmit={e=>{e.preventDefault();void submit();}}>
    {reset?<><label>{copy('Nueva contraseña','New password')}<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} disabled={busy||!ready} onChange={e=>setPassword(e.target.value)}/></label><label>{copy('Repite la contraseña','Repeat password')}<input name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirm} disabled={busy||!ready} onChange={e=>setConfirm(e.target.value)}/></label></>:<label>{copy('Correo electrónico','Email address')}<input name="email" type="email" autoComplete="email" required maxLength={254} value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/></label>}
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    <Button type="submit" disabled={busy||!ready} aria-busy={busy}>{busy?copy('Procesando…','Processing…'):reset?copy('Guardar contraseña','Save password'):copy('Enviar enlace','Send link')}</Button>
   </form>
  </>}
  {(invalid||reset&&!!error)&&<Link href={'/admin/forgot-password?lang='+locale}>{copy('Solicitar otro enlace','Request another link')}</Link>}
  <Link href={'/admin?lang='+locale}>{copy('Volver al acceso','Back to sign in')}</Link>
 </section></main>;
}
