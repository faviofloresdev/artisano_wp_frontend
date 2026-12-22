'use client';
import {useEffect,useState} from 'react';
import styles from './admin-alerts.module.css';
type Kind='success'|'error'|'info';
type Notice={id:string;message:string;kind:Kind};
const eventName='artisano:admin-alert';
export function notifyAdmin(message:string,kind?:Kind){
 if(typeof window==='undefined'||!message)return;
 const tone=kind||(/^Copia preparada|^Copy prepared|^Prepara un nuevo ajuste|^Prepare a new adjustment/i.test(message)?'info':/no se pudo|no pud|could not|cannot|error|no puede|no puedes|ya existe|ya está en uso|no está disponible|already exists|already in use|no longer available|registro cambió|record changed|revisa|check |otra persona|someone else|no tienes|do not have|denied|conservamos|preserved|debe |must |vuelve|try again|no hay|not enough/i.test(message)?'error':/guardad|saved|publicad|published|actualizad|updated|archivad|archived|retirad|withdrawn|confirmad|confirmed|completad|completed|restaurad|restored|activad|activated/i.test(message)?'success':'info');
 window.dispatchEvent(new CustomEvent(eventName,{detail:{id:crypto.randomUUID(),message,kind:tone}}));
}
export function useAdminAlerts(message:string){useEffect(()=>{if(message)notifyAdmin(message);},[message]);}
export function AdminNotifications({locale}:{locale:'es'|'en'}){
 const[items,setItems]=useState<Notice[]>([]);
 useEffect(()=>{const timers=new Set<ReturnType<typeof setTimeout>>();
  const receive=(event:Event)=>{const item=(event as CustomEvent<Notice>).detail;setItems([item]);if(item.kind!=='error'){const timer=setTimeout(()=>{setItems(old=>old.filter(n=>n.id!==item.id));timers.delete(timer);},7000);timers.add(timer);}};
  window.addEventListener(eventName,receive);return()=>{window.removeEventListener(eventName,receive);timers.forEach(clearTimeout);};
 },[]);
 return <div className={styles.stack} aria-label={locale==='es'?'Notificaciones del panel':'Admin notifications'}>{items.map(item=><div key={item.id} className={`${styles.alert} ${styles[item.kind]}`} role="alert" data-admin-alert={item.kind}>
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/>{item.kind==='success'?<path d="m7 12 3 3 7-7"/>:<path d="M12 7v6m0 3h.01"/>}</svg>
  <p>{item.message}</p><button type="button" aria-label={locale==='es'?'Cerrar alerta':'Dismiss alert'} onClick={()=>setItems(old=>old.filter(n=>n.id!==item.id))}>×</button>
 </div>)}</div>;
}
