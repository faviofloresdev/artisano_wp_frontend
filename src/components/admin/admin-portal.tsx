'use client';
import Link from 'next/link';
import {StaffUsers} from './staff-users';
import{RefreshButton}from'./refresh-button';
import {AdminNotifications} from './admin-alerts';
import { WorkspaceNavigation, workspaceEntries, type AdminModule } from './workspace-navigation';
import { WorkspaceDashboard } from './workspace-dashboard';
import { ManagementEditor } from './management-editor';
import { MediaLibrary } from './media-library';
import { SetupKey } from './setup-key';
import { AuthenticatorCode } from './authenticator-code';
import { BrandLogo } from '@/components/site/brand-logo';
import { useCallback,useEffect,useRef,useState } from 'react';
import { Button } from '@/components/ui/button';
import { ContentEditor } from './content-editor';
import{EmailEditor}from'./email-editor';
import {ColumnGrid} from './column-grid';
import {SalesEditor} from './sales-editor';

type Stage='login'|'factor'|'enroll'|'confirm'|'backups'|'ready';
interface Profile { id?:string;name:string;role:string;capabilities:{action:string;locales:string[]}[]; }
interface Category { id:string;code?:string;active?:boolean;rowVersion?:number; }
const words={
 es:{title:'Acceso del personal',email:'Correo',password:'Contraseña',signIn:'Continuar',factor:'Verifica tu acceso',code:'Código de tu autenticador',verify:'Verificar',enroll:'Configura tu autenticador',setup:'Generar clave de configuración',setupText:'Añade esta clave a tu aplicación autenticadora y confirma un código. La configuración aún no concede acceso al negocio.',backups:'Guarda tus códigos de respaldo',backupText:'Cada código se puede usar una sola vez junto a tu contraseña. Guárdalos fuera de este navegador.',saved:'Ya guardé mis códigos',backup:'Usar código de respaldo',totp:'Usar autenticador',signOut:'Cerrar sesión',categories:'Categorías',empty:'No hay categorías dentro de tu acceso asignado.',readOnly:'Consulta de registros base. La creación, edición y publicación se implementarán en el siguiente incremento.',denied:'Tu acceso no está habilitado para esta operación.',invalid:'Revisa tus credenciales o el código e inténtalo de nuevo.',unavailable:'El servicio no está disponible. Tus datos de negocio permanecen protegidos. Inténtalo nuevamente.',limited:'Demasiados intentos. Espera antes de volver a intentarlo.',loading:'Comprobando acceso…',required:'Completa los campos requeridos.',start:'Volver al acceso',restricted:'Acceso exclusivo para el personal autorizado.',locale:'Idioma del contenido',retry:'Actualizar consulta',session:'La sesión dura hasta 30 minutos sin actividad y un máximo de 8 horas. No compartas este equipo con la sesión abierta.'},
 en:{title:'Staff sign in',email:'Email',password:'Password',signIn:'Continue',factor:'Verify your access',code:'Authenticator code',verify:'Verify',enroll:'Set up your authenticator',setup:'Generate setup key',setupText:'Add this key to your authenticator app and confirm a code. Setup alone does not grant business access.',backups:'Save your backup codes',backupText:'Each code can be used once alongside your password. Store them outside this browser.',saved:'I saved my codes',backup:'Use a backup code',totp:'Use authenticator',signOut:'Sign out',categories:'Categories',empty:'There are no categories within your assigned access.',readOnly:'Core record lookup. Creating, editing and publishing will be implemented in the next increment.',denied:'Your access is not enabled for this operation.',invalid:'Check your credentials or code and try again.',unavailable:'The service is unavailable. Business data remains protected. Please try again.',limited:'Too many attempts. Wait before trying again.',loading:'Checking access…',required:'Complete the required fields.',start:'Back to sign in',restricted:'Access for authorized staff only.',locale:'Content language',retry:'Refresh records',session:'Sessions last up to 30 minutes without activity and a maximum of 8 hours. Sign out on shared devices.'},
};
class RequestError extends Error { constructor(public status:number,public code:string){super(code);} }
async function api(path:string,body?:Record<string,unknown>){
 const response=await fetch('/api/staff/'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(path.startsWith('auth/')?40000:10000)});
 const result=await response.json();if(!response.ok)throw new RequestError(response.status,result.error?.code||result.code||'STAFF_REQUEST_FAILED');return result;
}
export function AdminPortal({locale:initialLocale}:{locale:'es'|'en'}){
 const[locale,setLocale]=useState(initialLocale);
 const[module,setModule]=useState<AdminModule>('home');
 const[storeRetailerName,setStoreRetailerName]=useState<string|undefined>();
 const[contentDirty,setContentDirty]=useState(false);
 const changeModule=(next:AdminModule)=>{if(next===module||!contentDirty||window.confirm(locale==='es'?'Tienes cambios sin guardar. ¿Quieres descartarlos?':'You have unsaved changes. Discard them?')){setModule(next);requestAnimationFrame(()=>document.getElementById('workspace-title')?.focus({preventScroll:true}));}};
 const t=words[locale];const[stage,setStage]=useState<Stage>('login');const[checking,setChecking]=useState(true);const[busy,setBusy]=useState(false);const[error,setError]=useState('');
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[code,setCode]=useState('');const[useBackup,setUseBackup]=useState(false);const[setupKey,setSetupKey]=useState('');const[backupCodes,setBackupCodes]=useState<string[]>([]);
 const[profile,setProfile]=useState<Profile|null>(null);const[categories,setCategories]=useState<Category[]>([]);const contentLocale=locale;const lock=useRef(false);const notice=useRef<HTMLParagraphElement>(null);const lastActivity=useRef(Date.now());
 useEffect(()=>{document.documentElement.lang=locale;},[locale]);
 const fail=useCallback((cause:unknown)=>{
  if(cause instanceof RequestError&&cause.code==='INVALID_TWO_FACTOR_COOKIE'){
   setStage('login');setPassword('');setCode('');setUseBackup(false);setSetupKey('');
   setError(locale==='es'?'La verificación anterior terminó o venció. Inicia sesión nuevamente y usa un código nuevo.':'The previous verification ended or expired. Sign in again and use a new code.');
   requestAnimationFrame(()=>notice.current?.focus());return;
  }
  setError(cause instanceof RequestError?(cause.status===429?t.limited:cause.status>=500?t.unavailable:cause.status===403?t.denied:t.invalid):t.unavailable);
  requestAnimationFrame(()=>notice.current?.focus());
 },[t,locale]);
 const inspect=useCallback(async()=>{
  const result=await api('session');setProfile(result.data);setStage('ready');setSetupKey('');setCode('');
 },[]);
 useEffect(()=>{let alive=true;(async()=>{try{const result=await api('session');if(alive){setProfile(result.data);setStage('ready');}}catch(cause){if(alive&&cause instanceof RequestError&&cause.status>=500)fail(cause);}finally{if(alive)setChecking(false);}})();return()=>{alive=false;};},[fail]);
 const execute=async(work:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await work();}catch(cause){fail(cause);}finally{lock.current=false;setBusy(false);}};
 const signOut=useCallback(async()=>{await api('auth/sign-out',{});setStage('login');setProfile(null);setCategories([]);setPassword('');setCode('');setSetupKey('');setBackupCodes([]);setModule('home');},[]);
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
 const expireSession=useCallback(()=>{setProfile(null);setCategories([]);setStage('login');setContentDirty(false);},[]);
 const canSales=profile?.capabilities.some(cap=>cap.action==='order.read'&&cap.locales.includes(locale));
 const paymentLocales=profile?.role==='administrator'?(profile.capabilities.find(c=>c.action==='finances.edit')?.locales||[]).filter(language=>profile.capabilities.some(c=>c.action==='order.create_assisted'&&c.locales.includes(language))):[];
 const canCreateSales=!!profile&&['operator','administrator'].includes(profile.role)&&profile.capabilities.some(cap=>cap.action==='order.create_assisted'&&cap.locales.includes(locale));
 const entries=workspaceEntries(locale,profile?.capabilities||[]);
 const roleLabel=({administrator:locale==='es'?'Administrador':'Administrator',operator:locale==='es'?'Operador':'Operator',editor:'Editor',viewer:locale==='es'?'Consulta':'Viewer'} as Record<string,string>)[profile?.role||'']||'';
 return <div className={`admin-app ${stage==='ready'?'workspace-app':''}`}>
  <AdminNotifications locale={locale}/>
  {stage==='ready'&&<WorkspaceNavigation entries={entries} current={module} onChange={next=>{setStoreRetailerName(undefined);changeModule(next);}} locale={locale}/>}
  <header className="admin-header site-container">{stage==='ready'&&<div className="workspace-account"><span className="workspace-avatar" aria-hidden="true">{profile?.name.slice(0,1).toUpperCase()}</span><span><strong>{profile?.name}</strong><small>{roleLabel}</small></span></div>}{stage!=='ready'&&<BrandLogo className="admin-logo" priority/>}<div className="admin-interface-language"><label htmlFor="admin-interface-language">{locale==='es'?'Idioma':'Language'}</label><select id="admin-interface-language" value={locale} disabled={busy} onChange={event=>{const next=event.target.value as 'es'|'en';if(contentDirty&&!window.confirm(locale==='es'?'Tienes cambios sin guardar. \u00bfQuieres descartarlos y cambiar el idioma?':'You have unsaved changes. Discard them and change language?'))return;setContentDirty(false);setLocale(next);window.history.replaceState(null,'',next==='en'?'/admin?lang=en':'/admin?lang=es');}}><option value="es">Español</option><option value="en">English</option></select></div>{profile&&<Button className="admin-sign-out" variant="outline" disabled={busy} onClick={()=>execute(signOut)}>{t.signOut}</Button>}</header>
  <main key={locale} className={`admin-main site-container ${stage==='ready'?'admin-main--wide':stage==='factor'||stage==='confirm'?'admin-main--verify':''}`}>
   {stage==='ready'&&<p className="workspace-page-group">{entries.find(e=>e.id===module)?.group}</p>}
   <h1 tabIndex={-1} id="workspace-title">{stage==='ready'?(entries.find(e=>e.id===module)?.label||t.categories):stage==='factor'||stage==='confirm'?t.factor:stage==='enroll'?t.enroll:stage==='backups'?t.backups:t.title}</h1>
   {stage==='ready'&&<p className="workspace-page-description">{entries.find(e=>e.id===module)?.description||(locale==='es'?'Gestiona tu tienda, tus pedidos y el contenido de ARTISANO.':'Manage your store, orders and ARTISANO website content.')}</p>}
   {stage==='ready'&&module==='home'&&profile&&<WorkspaceDashboard entries={entries} locale={locale} onChange={changeModule} onSessionExpired={expireSession}/>}
   {stage==='ready'&&['catalog-attributes','products','variants','categories','attributes','inventory','customers','shipping','taxes','plans','subscriptions','newsletter','finances','retailers'].includes(module)&&profile?.capabilities.some(c=>c.action===module+'.read'&&c.locales.includes(locale))&&<ManagementEditor key={module} preferenceOwner={profile?.id} resource={module} locale={locale} onOpenStores={profile?.capabilities.some(c=>c.action==='content.read')?name=>{setStoreRetailerName(name);changeModule('stores');}:undefined} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='users'&&profile?.role==='administrator'&&<StaffUsers locale={locale} owner={profile.id} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='media'&&<MediaLibrary locale={locale}/>}
   {stage==='ready'&&module==='stores'&&profile?.capabilities.some(c=>c.action==='content.read')&&<ContentEditor key="stores" initialKey="stores" initialRetailerName={storeRetailerName} locale={locale} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='shipments'&&canSales&&<SalesEditor key="shipments" trackingOnly locale={locale} orderLocales={profile?.capabilities.find(c=>c.action==='order.read')?.locales} transitionLocales={profile?.capabilities.find(c=>c.action==='order.transition')?.locales} canCreate={false} canTransition={!!profile&&['operator','administrator'].includes(profile.role)&&profile.capabilities.some(c=>c.action==='order.transition')} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='emails'&&profile?.capabilities.some(cap=>cap.action==='content.read')&&<EmailEditor locale={locale} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='content'&&profile?.capabilities.some(cap=>cap.action==='content.read')&&<ContentEditor locale={locale} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='instagram'&&profile?.capabilities.some(cap=>cap.action==='content.read')&&<ContentEditor key="instagram" initialKey="home-instagram" locale={locale} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {stage==='ready'&&module==='sales'&&canSales&&<SalesEditor locale={locale} paymentLocales={paymentLocales} orderLocales={profile?.capabilities.find(c=>c.action==='order.read')?.locales} transitionLocales={profile?.capabilities.find(c=>c.action==='order.transition')?.locales} canCreate={canCreateSales} canTransition={!!profile&&['operator','administrator'].includes(profile.role)&&profile.capabilities.some(cap=>cap.action==='order.transition')} onDirtyChange={setContentDirty} onSessionExpired={expireSession}/>}
   {checking?<p role="status">{t.loading}</p>:<>
    {error&&<p ref={notice} tabIndex={-1} role="alert" className="form-status admin-alert">{error}</p>}
    {stage==='login'&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{if(!email||!password){setError(t.required);return;}const r=await api('auth/sign-in/email',{email,password,rememberMe:false});setPassword('');setCode('');if(r.twoFactorRedirect){setStage('factor');}else{try{await inspect();}catch(cause){if(cause instanceof RequestError&&cause.code==='STAFF_MFA_REQUIRED')setStage('enroll');else throw cause;}}});}}>
     <div className="form-field"><label htmlFor="staff-email">{t.email}</label><input id="staff-email" name="email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></div>
     <div className="form-field"><label htmlFor="staff-password">{t.password}</label><input id="staff-password" name="password" type="password" autoComplete="current-password" required maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></div>
     <Button type="submit" disabled={busy} aria-busy={busy}>{t.signIn}</Button><p><Link href={"/admin/forgot-password?lang="+locale}>{locale==='es'?'Olvid\u00e9 mi contrase\u00f1a':'Forgot password'}</Link></p><p className="admin-help">{t.restricted}</p>
    </form>}
    {stage==='enroll'&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{const r=await api('auth/two-factor/enable',{password,method:'totp'});setPassword('');setSetupKey(new URL(r.totpURI).searchParams.get('secret')||'');setBackupCodes(r.backupCodes);setStage('confirm');});}}><p>{t.setupText}</p><div className="form-field"><label htmlFor="enroll-password">{t.password}</label><input id="enroll-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></div><Button type="submit" disabled={busy}>{t.setup}</Button></form>}
    {(stage==='factor'||stage==='confirm')&&<form className="contact-form" onSubmit={e=>{e.preventDefault();void execute(async()=>{await api(useBackup?'auth/two-factor/verify-backup-code':'auth/two-factor/verify-totp',{code});setCode('');if(stage==='confirm')setStage('backups');else await inspect();});}}>
     {setupKey&&<><p>{t.setupText}</p><SetupKey key={setupKey} value={setupKey} locale={locale}/></>}
     {useBackup?<div className="form-field"><label htmlFor="staff-code">{t.backup}</label><input id="staff-code" name="code" autoComplete="off" required maxLength={64} value={code} disabled={busy} onChange={e=>setCode(e.target.value)}/></div>:<AuthenticatorCode value={code} onChange={setCode} label={t.code} locale={locale} disabled={busy}/>}
     <Button type="submit" disabled={busy} aria-busy={busy}>{t.verify}</Button>
     {stage==='factor'&&<button type="button" className="text-link admin-text-button" onClick={()=>{setUseBackup(!useBackup);setCode('');}}>{useBackup?t.totp:t.backup}</button>}
     {stage==='factor'&&<button type="button" className="text-link admin-restart-access" disabled={busy} onClick={()=>{setStage('login');setPassword('');setCode('');setUseBackup(false);setError('');}}>{t.start}</button>}
    </form>}
    {stage==='backups'&&<section><p>{t.backupText}</p><ul className="admin-backup-list">{backupCodes.map(item=><li key={item}><code>{item}</code></li>)}</ul><Button disabled={busy} onClick={()=>execute(async()=>{await inspect();setBackupCodes([]);})}>{t.saved}</Button></section>}
    {stage==='ready'&&module==='categories'&&!profile?.capabilities.some(c=>c.action==='categories.read')&&<section className="admin-category-list"><div className="workspace-section-heading"><p>{locale==='es'?'Organización del catálogo de productos.':'Your product catalog organization.'}</p><span className="workspace-badge">{locale==='es'?'Solo consulta':'Read only'}</span></div><div className="admin-toolbar"><RefreshButton label={locale==='es'?'Actualizar':'Refresh'} disabled={busy||!canRead} onClick={()=>execute(async()=>{const r=await api('categories?locale='+contentLocale);setCategories(r.data.items);})}/></div>
     {!canRead?<p role="status">{t.denied}</p>:categories.length===0?<p role="status">{t.empty}</p>:<ColumnGrid<Category> resource="categories-readonly" owner={profile?.id} locale={locale} rows={categories} rowKey={item=>item.id} defaults={['name','status']} columns={[{id:'name',label:locale==='es'?'Categoría':'Category',render:item=><><strong>{item.code?item.code.charAt(0).toUpperCase()+item.code.slice(1):item.id}</strong></>},{id:'status',label:locale==='es'?'Estado':'Status',render:item=><>{item.active!==undefined&&<span className={`workspace-badge ${item.active?'workspace-badge--active':''}`}>{item.active?(locale==='es'?'Activa':'Active'):(locale==='es'?'Inactiva':'Inactive')}</span>}</>}]}/>}
     <p className="admin-help">{t.session}</p>
    </section>}
   </>}
  </main>
 </div>;
}
