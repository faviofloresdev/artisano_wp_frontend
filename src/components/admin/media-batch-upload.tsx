'use client';

import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {notifyAdmin} from './admin-alerts';
import styles from './media-batch-upload.module.css';

type Status='pending'|'uploading'|'saved'|'failed'|'invalid';
type Entry={id:string;file:File;alt:string;status:Status;error:string};
const folders=['products','home','ingredients','stores','about','icons','other'];
function validation(file:File,es:boolean){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))return es?'Usa una imagen JPG, PNG o WebP.':'Use a JPG, PNG or WebP image.';
 if(file.size>4*1024*1024)return es?'Supera el máximo de 4 MB por imagen.':'Exceeds the 4 MB limit per image.';
 if(!file.size)return es?'El archivo está vacío.':'The file is empty.';
 if(file.name.length>200)return es?'El nombre debe tener como máximo 200 caracteres.':'The filename must be at most 200 characters.';
 return '';
}
function Preview({file}:{file:File}){
 const[url,setUrl]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(file);setUrl(next);return()=>URL.revokeObjectURL(next);},[file]);
 return url?<img src={url} alt="" width={64} height={64}/>:null;
}
export function MediaBatchUpload({locale,folder,onFolderChange,baseDescription,onBusyChange,onUploaded}:{
 locale:'es'|'en';folder:string;onFolderChange:(folder:string)=>void;baseDescription:string;
 onBusyChange:(busy:boolean)=>void;onUploaded:()=>Promise<unknown>;
}){
 const es=locale==='es',[entries,setEntries]=useState<Entry[]>([]),[busy,setBusy]=useState(false),[completed,setCompleted]=useState(0),[batchTotal,setBatchTotal]=useState(0);
 const lock=useRef(false),input=useRef<HTMLInputElement>(null);
 const candidates=entries.filter(entry=>entry.status==='pending'||entry.status==='failed');
 const missingDescription=candidates.some(entry=>!entry.alt.trim());
 const patch=(id:string,change:Partial<Entry>)=>setEntries(previous=>previous.map(entry=>entry.id===id?{...entry,...change}:entry));
 function add(files:FileList|null){
  if(lock.current||!files)return;
  const incoming=Array.from(files).map(file=>{
   const error=validation(file,es);
   return {id:crypto.randomUUID(),file,alt:baseDescription.trim()||file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim().slice(0,500),status:error?'invalid' as const:'pending' as const,error};
  });
  setEntries(previous=>[...previous,...incoming.filter(next=>!previous.some(old=>old.file.name===next.file.name&&old.file.size===next.file.size&&old.file.lastModified===next.file.lastModified))]);
  if(input.current)input.current.value='';
 }
 async function upload(){
  if(lock.current||!candidates.length||missingDescription)return;
  lock.current=true;setBusy(true);onBusyChange(true);setCompleted(0);setBatchTotal(candidates.length);
  let saved=0,failed=0;
  try{
   for(const entry of candidates){
    patch(entry.id,{status:'uploading',error:''});
    try{
     const base64=await new Promise<string>((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('READ'));reader.onabort=()=>reject(new Error('READ'));reader.readAsDataURL(entry.file);
     });
     const response=await fetch('/api/staff/media/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locale,requestId:entry.id,filename:entry.file.name,folder,alt:entry.alt.trim(),base64}),signal:AbortSignal.timeout(30000)});
     if(!response.ok)throw new Error(String(response.status));
     const result=await response.json();if(typeof result.data?.url!=='string')throw new Error('RESPONSE');
     patch(entry.id,{status:'saved',error:''});saved++;
    }catch(error){
     const code=error instanceof Error?error.message:'';
     const message=code==='401'||code==='403'?(es?'Revisa tu sesión y tus permisos para subir imágenes.':'Check your session and image upload permissions.'):code==='429'?(es?'Espera un momento y vuelve a intentar.':'Wait a moment and retry.'):code==='413'?(es?'El archivo supera el tamaño permitido.':'The file exceeds the upload limit.'):es?'No se pudo guardar. Revisa la conexión y el archivo, y vuelve a intentar.':'Could not save. Check the connection and file, then retry.';
     patch(entry.id,{status:'failed',error:message});failed++;
    }
    setCompleted(count=>count+1);
   }
   if(saved)await onUploaded();
   notifyAdmin(es?`${saved} imagen${saved===1?'':'es'} guardada${saved===1?'':'s'}.${failed?` ${failed} sin guardar; puedes reintentarlas.`:''}`:`${saved} image${saved===1?'':'s'} saved.${failed?` ${failed} not saved; you can retry them.`:''}`,failed?'error':'success');
  }finally{lock.current=false;setBusy(false);onBusyChange(false);}
 }
 const statusText=(status:Status)=>es?({pending:'Lista para subir',uploading:'Subiendo…',saved:'Guardada',failed:'No se pudo guardar',invalid:'Revisa el archivo'}[status]):({pending:'Ready to upload',uploading:'Uploading…',saved:'Saved',failed:'Could not save',invalid:'Check file'}[status]);
 return <div className={styles.upload} aria-label={es?'Subir imágenes':'Upload images'} aria-busy={busy}>
  <div className={styles.heading}><div><h3>{es?'Subir imágenes':'Upload images'}</h3><p>{es?'Selecciona varios archivos y revisa sus descripciones antes de subirlos. JPG, PNG o WebP; máximo 4 MB por imagen.':'Select multiple files and review their descriptions before uploading. JPG, PNG or WebP; up to 4 MB per image.'}</p></div></div>
  <div className={styles.controls}>
   <label htmlFor="media-file">{es?'Archivos':'Files'}<input ref={input} id="media-file" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={event=>add(event.target.files)}/></label>
   <label htmlFor="media-folder">{es?'Carpeta de destino':'Destination folder'}<select id="media-folder" value={folder} disabled={busy} onChange={event=>onFolderChange(event.target.value)}>{folders.map((value,index)=><option key={value} value={value}>{es?['Productos','Home','Ingredientes','Locales','Nosotros','Iconos','Otros'][index]:value}</option>)}</select></label>
  </div>
  {!!entries.length&&<>
   <ul className={styles.queue} aria-label={es?'Archivos seleccionados':'Selected files'}>{entries.map((entry,index)=><li key={entry.id} data-upload-status={entry.status}>
    <div className={styles.preview}>{entry.status!=='invalid'&&<Preview file={entry.file}/>}</div>
    <div className={styles.details}><strong>{entry.file.name}</strong><small>{(entry.file.size/1024/1024).toFixed(2)} MB</small><label htmlFor={index===0?'media-alt':'media-alt-'+entry.id}>{es?'Descripción de la imagen *':'Image description *'}</label><input id={index===0?'media-alt':'media-alt-'+entry.id} value={entry.alt} maxLength={500} required disabled={busy||entry.status==='saved'||entry.status==='invalid'} aria-invalid={!entry.alt.trim()&&entry.status!=='invalid'||undefined} onChange={event=>patch(entry.id,{alt:event.target.value})}/>{!entry.alt.trim()&&entry.status!=='invalid'&&<small className={styles.error}>{es?'Escribe una descripción.':'Enter a description.'}</small>}{entry.error&&<p className={styles.error}>{entry.error}</p>}</div>
    <div className={styles.result}><span>{statusText(entry.status)}</span><Button type="button" variant="outline" disabled={busy} aria-label={(es?'Quitar ':'Remove ')+entry.file.name} onClick={()=>setEntries(previous=>previous.filter(item=>item.id!==entry.id))}>{es?'Quitar':'Remove'}</Button></div>
   </li>)}</ul>
   <div className={styles.footer}><div role="status" aria-live="polite">{busy?<>{es?'Procesando':'Processing'} {completed} / {batchTotal}<progress value={completed} max={batchTotal} aria-label={es?'Progreso de carga':'Upload progress'}/></>:<>{entries.length} {es?'seleccionadas':'selected'} · {entries.filter(entry=>entry.status==='saved').length} {es?'guardadas':'saved'}</>}</div><div className={styles.actions}><Button type="button" variant="outline" disabled={busy} onClick={()=>setEntries([])}>{es?'Limpiar selección':'Clear selection'}</Button><Button data-media-upload type="button" disabled={busy||!candidates.length||missingDescription} onClick={()=>void upload()}>{busy?(es?'Subiendo…':'Uploading…'):candidates.length&&candidates.every(entry=>entry.status==='failed')?(es?'Reintentar pendientes':'Retry unsaved'):(es?`Subir imágenes (${candidates.length})`:`Upload images (${candidates.length})`)}</Button></div></div>
  </>}
 </div>;
}
