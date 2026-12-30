'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {RefreshButton} from './refresh-button';
import {ColumnGrid} from './column-grid';
import {notifyAdmin} from './admin-alerts';
import styles from './staff-users.module.css';
type User={id:string;name:string;email:string;role:string;active:boolean;version:number;mfaEnabled:boolean;passwordReady:boolean;deliveryState:string|null};
type Listing={items:User[];canEdit:boolean};
export function StaffUsers({locale,owner,onDirtyChange,onSessionExpired}:{locale:'es'|'en';owner?:string;onDirtyChange:(dirty:boolean)=>void;onSessionExpired:()=>void}){
 const es=locale==='es',[listing,setListing]=useState<Listing|null>(null),[target,setTarget]=useState<User|null|undefined>(),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[search,setSearch]=useState(''),[message,setMessage]=useState('');
 const[name,setName]=useState(''),[email,setEmail]=useState(''),[role,setRole]=useState('editor'),[active,setActive]=useState(true),[language,setLanguage]=useState(locale);
 const lock=useRef(false),retry=useRef<{signature:string;id:string}|null>(null);
 const copy=(spanish:string,english:string)=>es?spanish:english;
 useEffect(()=>{onDirtyChange(dirty);return()=>onDirtyChange(false);},[dirty,onDirtyChange]);
 const request=async(path:string,body?:any)=>{const r=await fetch('/api/staff/users'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)}),data=await r.json();if(!r.ok){if(r.status===401)onSessionExpired();throw Error(data.error?.code||'STAFF_SERVICE_UNAVAILABLE');}return data.data;};
 const error=(cause:any)=>{
  const code=cause.message;
  if(code==='STAFF_RECENT_MFA_REQUIRED')setListing(old=>old?{...old,canEdit:false}:old);
  const labels:Record<string,string>={STAFF_EMAIL_EXISTS:copy('Ese correo ya tiene un usuario. Edita su acceso desde el listado.','That email already has an account. Edit its access in the list.'),STAFF_RECENT_MFA_REQUIRED:copy('Verifica tu acceso nuevamente para administrar usuarios.','Verify your access again to manage users.'),STAFF_SELF_ACCESS_PROTECTED:copy('No puedes desactivar tu propio acceso ni cambiar tu rol de administrador.','You cannot disable your own access or change your administrator role.'),STAFF_LAST_ADMIN_REQUIRED:copy('Debe permanecer al menos un administrador activo.','At least one active administrator must remain.'),STAFF_USER_CONFLICT:copy('El usuario cambió. Actualiza el listado y revisa sus datos.','The user changed. Refresh the list and review their details.'),STAFF_EMAIL_NOT_CONFIGURED:copy('Configura el servicio de correo antes de enviar invitaciones.','Configure email delivery before sending invitations.'),STAFF_PERMISSION_DENIED:copy('Solo un administrador puede gestionar usuarios.','Only an administrator can manage users.'),STAFF_USER_INACTIVE:copy('Activa al usuario antes de enviarle un enlace.','Activate the user before sending a link.')};
  const text=labels[code]||copy('No se pudo completar. Conservamos tus datos; puedes volver a intentar.','Could not complete. Your changes are preserved; you can retry.');setMessage(text);notifyAdmin(text,'error');
 };
 const load=useCallback(async()=>{setBusy(true);try{setListing(await request(''));}catch(e){error(e);}finally{setBusy(false);}},[locale,onSessionExpired]); // Each language receives its own labels, not a new user scope.
 useEffect(()=>{void load();},[load]);
 const discard=()=>!dirty||window.confirm(copy('Tienes cambios sin guardar. ¿Quieres descartarlos?','Discard your unsaved changes?'));
 function edit(user:User|null){if(!discard())return;setTarget(user);setName(user?.name||'');setEmail(user?.email||'');setRole(user?.role||'editor');setActive(user?.active??true);setLanguage(locale);setDirty(false);setMessage('');retry.current=null;}
 async function execute(path:string,values:any,success:string){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');
  const signature=JSON.stringify({path,values});if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
  try{const result=await request(path,{...values,requestId:retry.current.id});retry.current=null;if(result.id)setDirty(false);notifyAdmin(success,'success');if(result.id){setTarget(result);setName(result.name);setRole(result.role);setActive(result.active);}await load();}
  catch(e){error(e);}finally{lock.current=false;setBusy(false);}
 }
 const change=()=>{setDirty(true);retry.current=null;};
 const roleLabel=(value:string)=>({administrator:copy('Administrador','Administrator'),editor:'Editor',viewer:copy('Lector','Reader'),operator:copy('Operador','Operator')}[value]||value);
 const delivery=(value:string|null)=>({pending:copy('Pendiente de envío','Awaiting delivery'),processing:copy('Enviando','Sending'),accepted:copy('Correo enviado','Email sent'),failed:copy('No enviado · solicitar otro enlace','Not sent · request another link'),cancelled:copy('Enlace reemplazado','Link replaced')}[value||'']||'—');
 return <section data-staff-users className={styles.users}>
  <div className={styles.toolbar}><label><span className="sr-only">{copy('Buscar usuarios','Search users')}</span><input type="search" placeholder={copy('Buscar por nombre o correo','Search name or email')} value={search} onChange={e=>setSearch(e.target.value)}/></label><RefreshButton label={copy('Actualizar usuarios','Refresh users')} disabled={busy} onClick={()=>{if(discard()){setTarget(undefined);setDirty(false);void load();}}}/><Button disabled={busy||!listing?.canEdit} onClick={()=>edit(null)}>{copy('Crear usuario','Create user')}</Button></div>
  {listing&&!listing.canEdit&&<div className={styles.notice}><p>{copy('Vuelve a iniciar sesión con tu autenticador para crear usuarios o cambiar sus accesos.','Sign in again with your authenticator to create users or change access.')}</p><Button variant="outline" onClick={async()=>{await fetch('/api/staff/auth/sign-out',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});onSessionExpired();}}>{copy('Verificar acceso','Verify access')}</Button></div>}
  {message&&<p role="alert" className={styles.error}>{message}</p>}
  {target!==undefined&&<form className={styles.form} onSubmit={e=>{e.preventDefault();void execute(target?'/'+target.id:'',target?{version:target.version,name,role,active}:{name,email,role,locale:language},target?copy('Usuario actualizado.','User updated.'):copy('Usuario creado. Recibirá un correo para definir su contraseña.','User created. They will receive an email to set their password.'));}}>
   <header><h2>{target?copy('Editar usuario','Edit user'):copy('Invitar al panel','Invite to the panel')}</h2><Button type="button" variant="outline" disabled={busy} onClick={()=>{if(discard()){setTarget(undefined);setDirty(false);}}}>{copy('Cerrar formulario','Close form')}</Button></header>
   <div className={styles.fields}>
    <label>{copy('Nombre completo','Full name')}<input name="name" required maxLength={120} value={name} disabled={busy} onChange={e=>{setName(e.target.value);change();}}/></label>
    <label>{copy('Correo electrónico','Email address')}<input name="email" type="email" required maxLength={254} value={email} disabled={busy||!!target} onChange={e=>{setEmail(e.target.value);change();}}/></label>
    <label>{copy('Rol','Role')}<select name="role" value={role} disabled={busy||target?.id===owner} onChange={e=>{setRole(e.target.value);change();}}><option value="administrator">{roleLabel('administrator')}</option><option value="editor">Editor</option><option value="viewer">{roleLabel('viewer')}</option></select></label>
    {!target?<label>{copy('Idioma del correo','Email language')}<select name="language" value={language} disabled={busy} onChange={e=>{setLanguage(e.target.value as 'es'|'en');change();}}><option value="es">Español</option><option value="en">English</option></select></label>:<label className={styles.switch}><input type="checkbox" role="switch" checked={active} disabled={busy||target.id===owner} onChange={e=>{setActive(e.target.checked);change();}}/>{copy('Acceso activo','Active access')}</label>}
   </div>
   <p className={styles.help}>{copy('Administrador: control completo. Editor: catálogo, contenido e imágenes. Lector: consulta sin cambios. Cada usuario configura su autenticador al ingresar.','Administrator: full control. Editor: catalog, content and images. Reader: read-only access. Each user sets up their authenticator when signing in.')}</p>
   <Button type="submit" disabled={busy||!listing?.canEdit}>{target?copy('Guardar cambios','Save changes'):copy('Crear y enviar invitación','Create and send invitation')}</Button>
  </form>}
  {listing&&<ColumnGrid<User> resource="staff-users" owner={owner} locale={locale} rows={listing.items.filter(user=>(user.name+' '+user.email).toLowerCase().includes(search.toLowerCase()))} rowKey={user=>user.id} defaults={['identity','role','status','mfa','delivery']} columns={[
   {id:'identity',label:copy('Usuario','User'),render:user=><div className={styles.identity}><strong>{user.name}</strong><span>{user.email}</span></div>},
   {id:'role',label:copy('Rol','Role'),render:user=>roleLabel(user.role)},
   {id:'status',label:copy('Acceso','Access'),render:user=><span className="workspace-badge">{!user.active?copy('Desactivado','Disabled'):!user.passwordReady?copy('Invitado','Invited'):copy('Activo','Active')}</span>},
   {id:'mfa',label:copy('Autenticador','Authenticator'),render:user=>user.mfaEnabled?copy('Configurado','Configured'):copy('Pendiente','Pending')},
   {id:'delivery',label:copy('Último correo de acceso','Latest access email'),render:user=>delivery(user.deliveryState)},
   {id:'actions',label:copy('Acciones','Actions'),fixed:true,render:user=><><Button variant="outline" disabled={busy||!listing.canEdit} onClick={()=>edit(user)}>{copy('Editar','Edit')}</Button><Button variant="outline" disabled={busy||!listing.canEdit||!user.active} onClick={()=>void execute('/'+user.id+'/password-link',{locale},copy('Se solicitó un nuevo enlace por correo.','A new email link was requested.'))}>{copy('Enviar enlace','Send link')}</Button></>}
  ]}/> }
 </section>;
}
