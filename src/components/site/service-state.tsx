'use client';

import {useEffect,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/routes';
import styles from './service-state.module.css';

export type ServiceStateKind='not-found'|'unavailable'|'unexpected';
const text={
 es:{missing:'Página no encontrada',missingTitle:'Este camino no llegó a la mesa.',missingText:'No encontramos la página que buscas. Es posible que el enlace haya cambiado o que el recurso ya no esté disponible.',technical:'Estamos teniendo un problema técnico',technicalTitle:'Volvemos en un momento.',technicalText:'No pudimos cargar esta información. Inténtalo de nuevo en unos momentos; estamos aquí para ayudarte.',unexpectedTitle:'Algo no salió como esperábamos.',unexpectedText:'Esta página encontró un problema al cargar. Puedes reintentar o regresar al inicio para continuar.',offlineTitle:'Parece que no tienes conexión.',offlineText:'Revisa tu conexión a internet y vuelve a intentarlo cuando estés conectado.',retry:'Volver a intentar',trying:'Intentando…',home:'Volver al inicio',shop:'Explorar la tienda',admin:'Volver al panel',help:'¿Necesitas ayuda?',call:'Llámanos',brand:'Ir al inicio de ARTISANO',offline:'Sin conexión a internet.',offlineNote:'Algunas funciones no estarán disponibles hasta que recuperes la conexión.'},
 en:{missing:'Page not found',missingTitle:'This path missed the table.',missingText:'We couldn’t find the page you’re looking for. The link may have changed or the resource may no longer be available.',technical:'We’re having a technical problem',technicalTitle:'We’ll be back in a moment.',technicalText:'We couldn’t load this information. Please try again in a moment; we’re here to help.',unexpectedTitle:'Something didn’t go as expected.',unexpectedText:'This page ran into a problem while loading. You can try again or return home to continue.',offlineTitle:'You appear to be offline.',offlineText:'Check your internet connection and try again when you’re back online.',retry:'Try again',trying:'Trying…',home:'Back to home',shop:'Explore the shop',admin:'Back to dashboard',help:'Need a hand?',call:'Call us',brand:'Go to ARTISANO home',offline:'No internet connection.',offlineNote:'Some features will be unavailable until your connection is restored.'},
};
function useOffline(){
 const [offline,setOffline]=useState(false);
 useEffect(()=>{const update=()=>setOffline(!navigator.onLine);update();window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
 return offline;
}
export function ConnectionNotice({locale}:{locale:Locale}){
 const offline=useOffline(),t=text[locale];
 return offline?<div className={styles.notice} role="status" data-connection-notice>{t.offline} <span>{t.offlineNote}</span></div>:null;
}
function RefreshAction({locale,reset}:{locale:Locale;reset?:()=>void}){
 const router=useRouter(),[pending,startTransition]=useTransition(),t=text[locale];
 return <button type="button" className="brand-cta" disabled={pending} aria-busy={pending} data-error-retry onClick={()=>startTransition(()=>{router.refresh();reset?.();})}>{pending?t.trying:t.retry}<span aria-hidden="true">↻</span></button>;
}
export function ServiceState({locale,kind='unavailable',reset,compact=false,admin=false,fullReload=false}:{locale:Locale;kind?:ServiceStateKind;reset?:()=>void;compact?:boolean;admin?:boolean;fullReload?:boolean}){
 const offline=useOffline(),t=text[locale],missing=kind==='not-found';
 const title=offline&&!missing?t.offlineTitle:missing?t.missingTitle:kind==='unexpected'?t.unexpectedTitle:t.technicalTitle;
 const description=offline&&!missing?t.offlineText:missing?t.missingText:kind==='unexpected'?t.unexpectedText:t.technicalText;
 useEffect(()=>{if(!compact)document.title=`${missing?t.missing:t.technical} · ARTISANO`;},[compact,missing,t]);
 const Heading=compact?'h2':'h1';
 return <section className={`${styles.state}${compact?' '+styles.compact:''}`} data-service-state={kind} aria-label={missing?t.missing:t.technical}>
  {!compact&&<><title>{missing?t.missing:t.technical} · ARTISANO</title><meta name="robots" content="noindex,nofollow"/></>}
  <div className={styles.visual} aria-hidden="true">{missing?<span className={styles.number}>404</span>:<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M12 24a29 29 0 0 1 40 0M20 34a18 18 0 0 1 24 0M28 44a6 6 0 0 1 8 0M10 10l44 44"/><circle cx="32" cy="53" r="1.5" fill="currentColor" stroke="none"/></svg>}</div>
  <div className={styles.copy}><p className={styles.eyebrow}>{missing?t.missing:t.technical}</p><Heading>{title}</Heading><p className={styles.description}>{description}</p>
   <div className={styles.actions}>{!missing&&(fullReload?<button type="button" className="brand-cta" data-error-retry onClick={()=>window.location.reload()}>{t.retry}<span aria-hidden="true">↻</span></button>:<RefreshAction locale={locale} reset={reset}/>)}<a href={admin?'/admin':href(locale)} className={missing?'brand-cta':styles.secondary}>{admin?t.admin:t.home}</a>{missing&&!admin&&<a href={href(locale,'shop')} className={styles.secondary}>{t.shop}</a>}</div>
   <p className={styles.help}>{t.help} <a href="tel:+12394286900">{t.call}: +1 (239) 428-6900</a></p>
  </div>
 </section>;
}
/** Independent of CMS, catalog, cart and authentication providers. */
export function ErrorDocument({kind,reset}:{kind:ServiceStateKind;reset?:()=>void}){
 const [locale,setLocale]=useState<Locale>('es'),[admin,setAdmin]=useState(false);
 useEffect(()=>{const parts=window.location.pathname.split('/');const language=parts[1]==='en'?'en':'es';setLocale(language);setAdmin(parts[1]==='admin');document.documentElement.lang=language;document.title=`${kind==='not-found'?text[language].missing:text[language].technical} · ARTISANO`;},[kind]);
 return <div className={styles.standalone}><header className={styles.brand}><a href={admin?'/admin':href(locale)} aria-label={text[locale].brand}>ARTISANO</a><nav className={styles.language} aria-label="Idioma / Language"><a href="/es" lang="es">Español</a><a href="/en" lang="en">English</a></nav></header><main><ServiceState locale={locale} kind={kind} reset={reset} admin={admin} fullReload/></main></div>;
}
