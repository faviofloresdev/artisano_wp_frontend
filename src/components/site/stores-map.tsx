'use client';
import {useEffect,useRef,useState} from 'react';
import type {Locale} from '@/lib/i18n';
import type {StoreLocation} from '@/lib/stores';
import {loadGoogleLibrary} from '@/lib/google-address';
import styles from './stores-page.module.css';
import{useExternalConsent,CookieSettingsButton}from'./cookie-preferences';

type Feature={getId:()=>string|number|undefined};
type MapView={data:{forEach:(callback:(feature:Feature)=>void)=>void;remove:(feature:Feature)=>void;addGeoJson:(data:unknown)=>unknown;setStyle:(style:(feature:Feature)=>unknown)=>void;addListener:(name:string,callback:(event:{feature:Feature})=>void)=>{remove:()=>void}};setCenter:(point:{lat:number;lng:number})=>void;setZoom:(zoom:number)=>void;fitBounds:(bounds:unknown,padding:number)=>void};
type MapLibrary={Map:new(host:HTMLElement,options:unknown)=>MapView};

export function StoresMap({locale,browserKey,stores,selected,onSelect}:{locale:Locale;browserKey:string;stores:StoreLocation[];selected:string|null;onSelect:(code:string)=>void}){
 const es=locale==='es',host=useRef<HTMLDivElement>(null),map=useRef<MapView|null>(null),library=useRef<MapLibrary|null>(null),select=useRef(onSelect),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);select.current=onSelect;
 const missingPoints=stores.filter(s=>s.latitude===null||s.longitude===null).length;
 const allowed=useExternalConsent();
 useEffect(()=>{
  if(!browserKey||!allowed)return;
  let active=true,listener:{remove:()=>void}|undefined;setFailed(false);setReady(false);
  const fail=()=>{if(active){setFailed(true);setReady(false);}};window.addEventListener('artisano-maps-error',fail);
  void loadGoogleLibrary<MapLibrary>(browserKey,'maps').then(api=>{
   if(!active||!host.current)return;library.current=api;
   const view=new api.Map(host.current,{center:{lat:27.8,lng:-81.6},zoom:6,mapTypeControl:false,streetViewControl:false,fullscreenControl:true,gestureHandling:'cooperative'});map.current=view;
   listener=view.data.addListener('click',event=>{const code=event.feature.getId();if(code!==undefined)select.current(String(code));});setReady(true);
  }).catch(fail);
  return()=>{active=false;listener?.remove();window.removeEventListener('artisano-maps-error',fail);map.current=null;library.current=null;};
 },[browserKey,attempt,allowed]);
 useEffect(()=>{
  const view=map.current,api=library.current;if(!ready||!view||!api)return;
  view.data.forEach(feature=>view.data.remove(feature));
  const points=stores.filter(s=>s.latitude!==null&&s.longitude!==null);
  view.data.addGeoJson({type:'FeatureCollection',features:points.map(s=>({type:'Feature',id:s.code,properties:{name:s.name},geometry:{type:'Point',coordinates:[s.longitude,s.latitude]}}))});
  const latitudes=points.map(s=>s.latitude!),longitudes=points.map(s=>s.longitude!);
  const bounds={north:Math.max(...latitudes),south:Math.min(...latitudes),east:Math.max(...longitudes),west:Math.min(...longitudes)};
  if(points.length===1){view.setCenter({lat:points[0].latitude!,lng:points[0].longitude!});view.setZoom(12);}else if(points.length>1)view.fitBounds(bounds,48);else{view.setCenter({lat:27.8,lng:-81.6});view.setZoom(6);}
 },[stores,ready]);
 useEffect(()=>{const view=map.current;if(!ready||!view)return;view.data.setStyle(feature=>({icon:{path:'M0-18C-10-18-16-11-16-3C-16 7 0 22 0 22S16 7 16-3C16-11 10-18 0-18Z',scale:.8,fillColor:String(feature.getId())===selected?'#f97c06':'#a10f22',fillOpacity:1,strokeColor:'#ffffff',strokeWeight:2},zIndex:String(feature.getId())===selected?2:1}));const chosen=stores.find(s=>s.code===selected);if(chosen?.latitude!=null&&chosen.longitude!=null){view.setCenter({lat:chosen.latitude,lng:chosen.longitude});view.setZoom(13);}},[selected,stores,ready]);
 const visible=!!browserKey&&!failed&&allowed;
 return <div className={styles.mapPanel} data-store-map><div ref={host} className={styles.map} hidden={!visible} role="region" aria-label={es?'Mapa de puntos de venta':'Retail locations map'}/>{(!visible||!ready)&&<div className={styles.mapFallback} role="status"><svg width="56" height="64" viewBox="0 0 56 64" fill="none" aria-hidden="true"><path d="M28 60S5 37 5 25a23 23 0 1 1 46 0C51 37 28 60 28 60Z" stroke="currentColor" strokeWidth="3"/><circle cx="28" cy="25" r="8" stroke="currentColor" strokeWidth="3"/></svg><h2>{failed?(es?'No pudimos cargar el mapa.':'We could not load the map.'):visible?(es?'Cargando mapa…':'Loading map…'):(es?'El listado siempre a mano.':'Your store list is always available.')}</h2><p>{visible?(es?'Estamos ubicando los puntos de venta.':'Locating retail stores.'):(es?'Consulta las direcciones en el listado. Puedes abrir las indicaciones de cada local en Google Maps.':'Check addresses in the list. Open directions to each store in Google Maps.')}</p>{!!browserKey&&!allowed&&<><p>{es?'Para activar el mapa, acepta los servicios externos.':'Allow external services to load the map.'}</p><CookieSettingsButton locale={locale}/></>}{failed&&<button type="button" className={styles.outline} onClick={()=>setAttempt(n=>n+1)}>{es?'Reintentar mapa':'Retry map'}</button>}</div>}{visible&&ready&&(missingPoints>0||stores.length===0)&&<p className={styles.mapNotice} data-store-map-notice role="status">{stores.length===0?(es?'No hay locales para estos filtros.':'No locations match these filters.'):(es?'Algunos locales aún no tienen coordenadas. Consulta sus direcciones en el listado.':'Some locations do not have coordinates yet. Check their addresses in the list.')}</p>}</div>;
}
