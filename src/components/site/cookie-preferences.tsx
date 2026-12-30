'use client';
import{useEffect,useRef,useState}from'react';
import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import{consentEvent,settingsEvent,readConsent,saveConsent,openCookieSettings}from'@/lib/cookie-consent';
import styles from'./cookie-preferences.module.css';

export function CookieSettingsButton({locale}:{locale:Locale}){return <button type="button" className={styles.settingsLink} onClick={openCookieSettings}>{locale==='es'?'Preferencias de cookies':'Cookie preferences'}</button>;}
export function useExternalConsent(){
 const[allowed,setAllowed]=useState(false);
 useEffect(()=>{const sync=()=>setAllowed(readConsent()?.external===true);sync();window.addEventListener(consentEvent,sync);window.addEventListener('focus',sync);return()=>{window.removeEventListener(consentEvent,sync);window.removeEventListener('focus',sync);};},[]);
 return allowed;
}
export function useAnalyticsConsent(){
 const[allowed,setAllowed]=useState(false);
 useEffect(()=>{const sync=()=>setAllowed(readConsent()?.analytics===true);sync();window.addEventListener(consentEvent,sync);window.addEventListener('focus',sync);return()=>{window.removeEventListener(consentEvent,sync);window.removeEventListener('focus',sync);};},[]);
 return allowed;
}
export function CookiePreferences({locale,analyticsAvailable=false}:{locale:Locale;analyticsAvailable?:boolean}){
 const last=useRef(false);
 const es=locale==='es',dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLElement|null>(null),[banner,setBanner]=useState(false),[external,setExternal]=useState(false),[analytics,setAnalytics]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{
  const sync=()=>{const saved=readConsent(),allowed=saved?.external===true,reload=last.current&&!allowed&&!!document.querySelector('script[data-artisano-maps],script[data-artisano-instagram]');last.current=allowed;setBanner(!saved);setExternal(allowed);setAnalytics(saved?.analytics===true);if(reload)window.location.reload();};
  const open=()=>{sync();opener.current=document.activeElement as HTMLElement;dialog.current?.showModal();};
  sync();window.addEventListener(settingsEvent,open);window.addEventListener('focus',sync);window.addEventListener(consentEvent,sync);
  return()=>{window.removeEventListener(settingsEvent,open);window.removeEventListener('focus',sync);window.removeEventListener(consentEvent,sync);};
 },[]);
 function close(){dialog.current?.close();opener.current?.focus({preventScroll:true});}
 function trapFocus(event:React.KeyboardEvent<HTMLDialogElement>){
  if(event.key!=='Tab')return;
  const controls=[...event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled)')].filter(e=>e.getClientRects().length>0);
  const first=controls[0],last=controls.at(-1);if(!first||!last)return;
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 }
 function choose(allow:boolean,allowAnalytics=false){
  const stored=saveConsent(allow,analyticsAvailable&&allowAnalytics);setBanner(false);setNotice(stored?'':es?'Tu elección se aplicará en esta pestaña. El navegador no permitió guardarla.':'Your choice applies in this tab. Your browser did not allow it to be saved.');close();
 }
 const title=es?'Tú eliges tus cookies.':'Your cookies. Your choice.';
 return <>
  {banner&&<section data-cookie-banner className={styles.banner} aria-labelledby="cookie-banner-title"><div className={styles.copy}><span className={styles.eyebrow}>ARTISANO</span><h2 id="cookie-banner-title">{title}</h2><p>{es?'Usamos cookies necesarias para el carrito, la seguridad y tus preferencias. Los mapas, la búsqueda de direcciones y las publicaciones de Instagram solo se activan si aceptas los servicios externos.':'We use necessary cookies for the cart, security and your preferences. Maps, address search and Instagram posts only load if you accept external services.'}{analyticsAvailable&&(es?' Google Analytics solo se activa si aceptas las cookies analíticas.':' Google Analytics only loads if you accept analytics cookies.')} <Link href={href(locale,'privacy')}>{es?'Política de privacidad':'Privacy policy'}</Link></p></div><div className={styles.actions}><button data-cookie-accept className="brand-cta" type="button" onClick={()=>choose(true,true)}>{es?'Aceptar todas':'Accept all'}</button><button data-cookie-reject className="brand-cta" type="button" onClick={()=>choose(false)}>{es?'Solo necesarias':'Necessary only'}</button><button type="button" className={styles.configure} onClick={openCookieSettings}>{es?'Configurar':'Customize'}</button></div></section>}
  <dialog ref={dialog} data-cookie-dialog className={styles.dialog} aria-labelledby="cookie-settings-title" onKeyDown={trapFocus} onClose={()=>opener.current?.focus({preventScroll:true})}>
   <div className={styles.dialogHeader}><h2 id="cookie-settings-title">{es?'Preferencias de cookies':'Cookie preferences'}</h2><button type="button" onClick={close} aria-label={es?'Cerrar preferencias':'Close preferences'}>×</button></div>
   <p>{es?'Puedes usar la web con las cookies necesarias. Conservaremos tu elección durante 180 días; puedes cambiarla desde el pie de página.':'You can use the site with necessary cookies. We remember your choice for 180 days; change it anytime from the footer.'}</p>
   <div className={styles.category}><div><h3>{es?'Necesarias':'Necessary'}</h3><p>{es?'Carrito, sesiones seguras del personal, prevención de abuso y registro de esta elección. Cloudflare Turnstile protege Contacto y newsletter; puede prepararse al cargar esos formularios.':'Cart, secure staff sessions, abuse prevention and remembering this choice. Cloudflare Turnstile protects Contact and newsletter forms and may prepare when they load.'}</p></div><span>{es?'Siempre activas':'Always active'}</span></div>
   <div className={styles.category}><label htmlFor="cookie-external"><h3>{es?'Servicios externos':'External services'}</h3><p>{es?'Google Maps, búsqueda de direcciones y publicaciones de Instagram. Sin ellos puedes consultar las tiendas, ingresar tu dirección manualmente y abrir los enlaces a Instagram.':'Google Maps, address search and Instagram posts. If disabled, you can use the store list, enter your address manually and open links to Instagram.'}</p></label><input id="cookie-external" type="checkbox" checked={external} onChange={e=>setExternal(e.target.checked)}/></div>
   {analyticsAvailable&&<div className={styles.category}><label htmlFor="cookie-analytics"><h3>{es?'Analíticas':'Analytics'}</h3><p>{es?'Google Analytics nos ayuda a medir las visitas y el uso de la web. Es opcional y no activa publicidad.':'Google Analytics helps us measure visits and website usage. It is optional and does not enable advertising.'}</p></label><input id="cookie-analytics" type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/></div>}
   <p className={styles.note}>{es?'No usamos herramientas de publicidad. Al desactivar servicios externos ya cargados, la página se recargará para detenerlos.':'We do not use advertising tools. Disabling external services that have already loaded will reload the page to stop them.'} <Link href={href(locale,'privacy')}>{es?'Ver privacidad':'View privacy policy'}</Link></p>
   <div className={styles.dialogActions}><button className="brand-cta" type="button" onClick={()=>choose(external,analytics)}>{es?'Guardar preferencias':'Save preferences'}</button><button className="brand-cta" type="button" onClick={()=>choose(false)}>{es?'Solo necesarias':'Necessary only'}</button></div>
  </dialog><p data-cookie-notice className={styles.notice} role="status">{notice}</p>
 </>;
}
