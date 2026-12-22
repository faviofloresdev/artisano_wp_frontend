'use client';
import{useEffect,useRef,useState}from'react';
import type{Locale}from'@/lib/i18n';
import{deliveryAddress,loadPlaces,type DeliveryAddress,type GooglePlace}from'@/lib/google-address';
import styles from'./address-autocomplete.module.css';
import{useExternalConsent,CookieSettingsButton}from'@/components/site/cookie-preferences';

export function AddressAutocomplete({locale,browserKey,disabled,onAddress,onEditing}:{locale:Locale;browserKey:string;disabled:boolean;onAddress:(address:DeliveryAddress)=>void;onEditing:()=>void}){
 const es=locale==='es',host=useRef<HTMLDivElement>(null),callbacks=useRef({onAddress,onEditing,disabled});
 callbacks.current={onAddress,onEditing,disabled};
 const[attempt,setAttempt]=useState(0),[status,setStatus]=useState(''),[failed,setFailed]=useState(false);
 const allowed=useExternalConsent();
 useEffect(()=>{
  if(!browserKey||!allowed)return;
  let active=true,searchFailed=false,selection=0,widget:(HTMLElement&{disabled:boolean})|undefined;
  const form=host.current?.closest('form');
  const manualEdit=(event:Event)=>{if(widget&&!widget.contains(event.target as Node)){selection++;if(!searchFailed)setStatus('');}};
  form?.addEventListener('input',manualEdit);
  const unavailable=()=>{if(active&&!searchFailed){searchFailed=true;selection++;if(widget){widget.disabled=true;widget.remove();}setFailed(true);setStatus(es?'El buscador de direcciones no está disponible. Escribe tu dirección en los campos de abajo.':'Address search is unavailable. Enter your address in the fields below.');}};
  window.addEventListener('artisano-maps-error',unavailable);
  setFailed(false);setStatus(es?'Cargando buscador de direcciones…':'Loading address search…');
  void loadPlaces(browserKey).then(library=>{
   if(!active||searchFailed)return;
   widget=new library.PlaceAutocompleteElement({includedRegionCodes:['us'],includedPrimaryTypes:['street_address'],requestedLanguage:locale,requestedRegion:'us',placeholder:es?'Busca tu dirección':'Search your address'});
   widget.disabled=callbacks.current.disabled;
   widget.setAttribute('aria-label',es?'Buscar dirección con Google Maps':'Search address with Google Maps');
   widget.addEventListener('input',()=>{if(searchFailed)return;selection++;callbacks.current.onEditing();setStatus('');});
   widget.addEventListener('gmp-error',unavailable);
   widget.addEventListener('gmp-select',event=>{
    if(searchFailed||callbacks.current.disabled)return;
    const id=++selection;callbacks.current.onEditing();setFailed(false);setStatus(es?'Completando dirección…':'Filling address…');
    void(async()=>{
     let timer:ReturnType<typeof setTimeout>|undefined;
     try{
      const place=(event as Event&{placePrediction:{toPlace:()=>GooglePlace}}).placePrediction.toPlace();
      await Promise.race([place.fetchFields({fields:['addressComponents']}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('TIMEOUT')),10000);})]);
      if(!active||id!==selection||callbacks.current.disabled)return;
      const address=deliveryAddress(place.addressComponents||[]);
      if(address.country!=='US'){setStatus(es?'Selecciona una dirección de Estados Unidos.':'Select an address in the United States.');return;}
      callbacks.current.onAddress(address);
      setStatus(address.state!=='FL'?(es?'Por ahora solo entregamos en zonas habilitadas de Florida.':'We currently deliver only to eligible areas of Florida.'):(es?'Revisa la dirección y completa el apartamento si corresponde.':'Review your address and add an apartment if needed.'));
     }catch{if(active&&id===selection)unavailable();}finally{clearTimeout(timer);}
    })();
   });
   host.current?.replaceChildren(widget);setStatus('');
  }).catch(unavailable);
  return()=>{active=false;selection++;form?.removeEventListener('input',manualEdit);window.removeEventListener('artisano-maps-error',unavailable);widget?.remove();};
 },[browserKey,locale,attempt,es,allowed]);
 useEffect(()=>{const widget=host.current?.firstElementChild as(HTMLElement&{disabled:boolean})|null;if(widget)widget.disabled=disabled;},[disabled]);
 if(!browserKey)return null;
 if(!allowed)return <div className={styles.search}><p className={styles.status}>{es?'Puedes escribir tu dirección abajo. Para usar el buscador de Google, acepta los servicios externos.':'Enter your address below. To use Google search, allow external services.'}</p><CookieSettingsButton locale={locale}/></div>;
 return <div className={styles.search} data-address-search><p className={styles.label}>{es?'Encuentra tu dirección':'Find your address'}</p><div ref={host} className={styles.widget}/><p className={styles.status} role="status">{status}</p>{failed&&<button type="button" disabled={disabled} onClick={()=>setAttempt(n=>n+1)}>{es?'Reintentar búsqueda':'Retry address search'}</button>}</div>;
}
