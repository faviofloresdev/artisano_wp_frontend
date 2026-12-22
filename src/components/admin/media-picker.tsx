'use client';
import {createContext,useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@/components/ui/button';
import styles from './media-picker.module.css';

export const MediaPickerBusyContext=createContext<((busy:boolean)=>void)|null>(null);

/** Keep library browsing separate from the unsaved product/content form. */
export function MediaPicker({locale,onClose,selectedCount,returnFocusId,children}:{locale:'es'|'en';onClose:()=>void;selectedCount?:number;returnFocusId:string;children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null),title=useId(),[busy,setBusy]=useState(false),es=locale==='es';
 useEffect(()=>{
  const previous=document.getElementById(returnFocusId),overflow=document.body.style.overflow,element=dialog.current;
  element?.showModal();document.body.style.overflow='hidden';
  return()=>{element?.close();document.body.style.overflow=overflow;previous?.focus({preventScroll:true});};
 },[]);
 return createPortal(<dialog ref={dialog} className={styles.dialog} aria-labelledby={title} onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
  <header className={styles.header}><div><h2 id={title}>{es?'Biblioteca de imágenes':'Image library'}</h2><p>{es?'Elige imágenes existentes o sube un archivo nuevo.':'Choose existing images or upload a new file.'}</p></div><Button type="button" variant="outline" className={styles.close} disabled={busy} aria-label={es?'Cerrar biblioteca':'Close library'} onClick={onClose}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></Button></header>
  <div className={styles.body}><MediaPickerBusyContext.Provider value={setBusy}>{children}</MediaPickerBusyContext.Provider></div>
  <footer className={styles.footer}><span role="status">{busy?(es?'Subiendo imagen…':'Uploading image…'):selectedCount!==undefined?(es?`${selectedCount} fotos en el producto`:`${selectedCount} product photos`):(es?'Selecciona una imagen para continuar.':'Select an image to continue.')}</span><Button type="button" disabled={busy} onClick={onClose}>{es?'Listo':'Done'}</Button></footer>
 </dialog>,document.body);
}
