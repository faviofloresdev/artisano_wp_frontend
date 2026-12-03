'use client';
import Image from 'next/image';
import { useCallback,useEffect,useRef,useState } from 'react';
import { Button } from '@/components/ui/button';

type Stage='login'|'factor'|'enroll'|'confirm'|'backups'|'ready';
interface Profile { name:string;role:string;capabilities:{action:string;locales:string[]}[]; }
interface Category { id:string;code?:string;active?:boolean;rowVersion?:number; }
const words={
 es:{title:'Acceso del personal',email:'Correo',password:'Contraseña',signIn:'Continuar',factor:'Verifica tu acceso',code:'Código de tu autenticador',verify:'Verificar',enroll:'Configura tu autenticador',setup:'Generar clave de configuración',setupText:'Añade esta clave a tu aplicación autenticadora y confirma un código. La configuración aún no concede acceso al negocio.',backups:'Guarda tus códigos de respaldo',backupText:'Cada código se puede usar una sola vez junto a tu contraseña. Guárdalos fuera de este navegador.',saved:'Ya guardé mis códigos',backup:'Usar código de respaldo',totp:'Usar autenticador',signOut:'Cerrar sesión',categories:'Categorías',empty:'No hay categorías dentro de tu acceso asignado.',readOnly:'Consulta de registros base. La creación, edición y publicación se implementarán en el siguiente incremento.',denied:'Tu acceso no está habilitado para esta operación.',invalid:'Revisa tus credenciales o el código e inténtalo de nuevo.',unavailable:'El servicio no está disponible. Tus datos de negocio permanecen protegidos. Inténtalo nuevamente.',limited:'Demasiados intentos. Espera antes de volver a intentarlo.',loading:'Comprobando acceso…',required:'Completa los campos requeridos.',start:'Volver al acceso',restricted:'Solo personal invitado. El alta por invitación y la recuperación por correo todavía no están habilitadas.',locale:'Idioma del contenido',retry:'Actualizar consulta',session:'La sesión dura hasta 30 minutos sin actividad y un máximo de 8 horas. No compartas este equipo con la sesión abierta.'},
 en:{title:'Staff sign in',email:'Email',password:'Password',signIn:'Continue',factor:'Verify your access',code:'Authenticator code',verify:'Verify',enroll:'Set up your authenticator',setup:'Generate setup key',setupText:'Add this key to your authenticator app and confirm a code. Setup alone does not grant business access.',backups:'Save your backup codes',backupText:'Each code can be used once alongside your password. Store them outside this browser.',saved:'I saved my codes',backup:'Use a backup code',totp:'Use authenticator',signOut:'Sign out',categories:'Categories',empty:'There are no categories within your assigned access.',readOnly:'Core record lookup. Creating, editing and publishing will be implemented in the next increment.',denied:'Your access is not enabled for this operation.',invalid:'Check your credentials or code and try again.',unavailable:'The service is unavailable. Business data remains protected. Please try again.',limited:'Too many attempts. Wait before trying again.',loading:'Checking access…',required:'Complete the required fields.',start:'Back to sign in',restricted:'Invited staff only. Invitations and email recovery are not enabled yet.',locale:'Content language',retry:'Refresh records',session:'Sessions last up to 30 minutes without activity and a maximum of 8 hours. Sign out on shared devices.'},
};
class RequestError extends Error { constructor(public status:number,public code:string){super(code);} }
async function api(path:string,body?:Record<string,unknown>){
 const response=await fetch('/api/staff/'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
 const result=await response.json();if(!response.ok)throw new RequestError(response.status,result.error?.code||result.code||'STAFF_REQUEST_FAILED');return result;
}
export function AdminPortal({locale}:{locale:'es'|'en'}){
 const t=words[locale];const[stage,setStage]=useState<Stage>('login');const[checking,setChecking]=useState(true);const[busy,setBusy]=useState(false);const[error,setError]=useState('');
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[code,setCode]=useState('');const[useBackup,setUseBackup]=useState(false);const[setupKey,setSetupKey]=useState('');const[backupCodes,setBackupCodes]=useState<string[]>([]);
 const[profile,setProfile]=useState<Profile|null>(null);const[categories,setCategories]=useState<Category[]>([]);const[contentLocale,setContentLocale]=useState<'es'|'en'>(locale);const lock=useRef(false);const notice=useRef<HTMLParagraphElement>(null);const lastActivity=useRef(Date.now());
 useEffect(()=>{document.documentElement.lang=locale;},[locale]);
 const fail=useCallback((cause:unknown)=>{
  setError(cause instanceof RequestError?(cause.status===429?t.limited:cause.status>=500?t.unavailable:cause.status===403?t.denied:t.invalid):t.unavailable);
  requestAnimationFrame(()=>notice.current?.focus());
 },[t]);
 const inspect=useCallback(async()=>{
  const result=await api('session');setProfile(result.data);setStage('ready');setSetupKey('');setCode('');
 },[]);
 useEffect(()=>{let alive=true;(async()=>{try{const result=await api('session');if(alive){setProfile(result.data);setStage('ready');}}catch(cause){if(alive&&cause instanceof RequestError&&cause.status>=500)fail(cause);}finally{if(alive)setChecking(false);}})();return()=>{alive=false;};},[fail]);
 const execute=async(work:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await work();}catch(cause){fail(cause);}finally{lock.current=false;setBusy(false);}};
 const signOut=useCallback(async()=>{await api('auth/sign-out',{});setStage('login');setProfile(null);setCategories([]);setPassword('');setCode('');setSetupKey('');setBackupCodes([]);},[]);
 useEffect(()=>{
  if(stage!=='ready')return;
  lastActivity.current=Date.now();
  const touch=()=>{lastActivity.current=Date.now();};window.addEventListener('pointerdown',touch);window.addEventListener('keydown',touch);
  const timer=setInterval(()=>{
   if(Date.now()-lastActivity.current>=29*60000)setError(locale==='es'?'La sesión está próxima a cerrarse por inactividad.':'Your session will expire soon due to inactivity.');
   if(Date.now()-lastActivity.current>=30*60000){setStage('login');setProfile(null);setCategories([]);void api('auth/sign-out',{}).catch(()=>{});}
  },15000);
  return()=>{clearInterval(timer);window.removeEventListener('pointerdown',touch);window.removeEventListener('keydown',touch);};
 },[stage,locale]);
 useEffect(()=>{
  if(stage!=='ready'||!profile)return;
  let alive=true;
  if(!profile.capabilities.some(p=>p.action==='category.read'&&p.locales.includes(contentLocale))){setCategories([]);return;}
  api('categories?locale='+contentLocale).then(r=>{if(alive)setCategories(r.data.items);}).catch(cause=>{if(alive){setCategories([]);fail(cause);if(cause instanceof RequestError&&cause.status===401){setProfile(null);setStage('login');}}});
  return()=>{alive=false;};
 },[stage,profile,contentLocale,fail]);
 const canRead=profile?.capabilities.some(p=>p.action==='category.read'&&p.locales.includes(contentLocale));
 return <div className="admin-app">
  <header className="admin-header site-container"><Image src="/brand/artisano-wordmark.png" alt="ARTISANO" width={180} height={60} priority/><a href={locale==='es'?'/admin?lang=en':'/admin'}>{locale==='es'?'English':'Español'}</a>{profile&&<Button variant="outline" disabled={busy} onClick={()=>execute(signOut)}>{t.signOut}</Button>}</header>
  <main className={`admin-main site-container ${stage==='ready'?'admin-main--wide':''}`}>
   <h1>{stage==='ready'?t.categories:stage==='factor'||stage==='confirm'?t.factor:stage==='enroll'?t.enroll:stage==='backups'?t.backups:t.title}</h1>
   {checking?<p role="status">{t.loading}</p>:<>
    {error&&<p ref={notice} tabIndex={-1} role="alert" className="form-status admin-alert">{error}</p>}
    {stage==='login'&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{if(!email||!password){setError(t.required);return;}const r=await api('auth/sign-in/email',{email,password,rememberMe:false});setPassword('');setCode('');if(r.twoFactorRedirect){setStage('factor');}else{try{await inspect();}catch(cause){if(cause instanceof RequestError&&cause.code==='STAFF_MFA_REQUIRED')setStage('enroll');else throw cause;}}});}}>
     <div className="form-field"><label htmlFor="staff-email">{t.email}</label><input id="staff-email" name="email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></div>
     <div className="form-field"><label htmlFor="staff-password">{t.password}</label><input id="staff-password" name="password" type="password" autoComplete="current-password" required maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></div>
     <Button type="submit" disabled={busy} aria-busy={busy}>{t.signIn}</Button><p className="admin-help">{t.restricted}</p>
    </form>}
    {stage==='enroll'&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{const r=await api('auth/two-factor/enable',{password,method:'totp'});setPassword('');setSetupKey(new URL(r.totpURI).searchParams.get('secret')||'');setBackupCodes(r.backupCodes);setStage('confirm');});}}><p>{t.setupText}</p><div className="form-field"><label htmlFor="enroll-password">{t.password}</label><input id="enroll-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></div><Button type="submit" disabled={busy}>{t.setup}</Button></form>}
    {(stage==='factor'||stage==='confirm')&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{await api(useBackup?'auth/two-factor/verify-backup-code':'auth/two-factor/verify-totp',{code});setCode('');if(stage==='confirm')setStage('backups');else await inspect();});}}>
     {setupKey&&<><p>{t.setupText}</p><code className="admin-setup-key">{setupKey}</code></>}
     <div className="form-field"><label htmlFor="staff-code">{useBackup?t.backup:t.code}</label><input id="staff-code" name="code" autoComplete="one-time-code" inputMode={useBackup?'text':'numeric'} required maxLength={useBackup?64:6} pattern={useBackup?undefined:'[0-9]{6}'} value={code} onChange={e=>setCode(e.target.value)}/></div>
     <Button type="submit" disabled={busy} aria-busy={busy}>{t.verify}</Button>
     {stage==='factor'&&<button type="button" className="text-link admin-text-button" onClick={()=>{setUseBackup(!useBackup);setCode('');}}>{useBackup?t.totp:t.backup}</button>}
    </form>}
    {stage==='backups'&&<section><p>{t.backupText}</p><ul className="admin-backup-list">{backupCodes.map(item=><li key={item}><code>{item}</code></li>)}</ul><Button disabled={busy} onClick={()=>execute(async()=>{await inspect();setBackupCodes([]);})}>{t.saved}</Button></section>}
    {stage==='ready'&&<section className="admin-category-list"><p>{profile?.name}</p><p>{t.readOnly}</p><div className="admin-toolbar"><label htmlFor="content-locale">{t.locale}</label><select id="content-locale" value={contentLocale} onChange={e=>{setCategories([]);setContentLocale(e.target.value as 'es'|'en');}}><option value="es">Español</option><option value="en">English</option></select><Button variant="outline" disabled={busy||!canRead} onClick={()=>execute(async()=>{const r=await api('categories?locale='+contentLocale);setCategories(r.data.items);})}>{t.retry}</Button></div>
     {!canRead?<p role="status">{t.denied}</p>:categories.length===0?<p role="status">{t.empty}</p>:<ul className="admin-records">{categories.map(item=><li key={item.id}><strong>{item.code||item.id}</strong>{item.active!==undefined&&<span>{item.active?(locale==='es'?'Activo':'Active'):(locale==='es'?'Inactivo':'Inactive')}</span>}{item.rowVersion!==undefined&&<span>{locale==='es'?'Versión':'Version'} {item.rowVersion}</span>}</li>)}</ul>}
     <p className="admin-help">{t.session}</p>
    </section>}
   </>}
  </main>
 </div>;
}
