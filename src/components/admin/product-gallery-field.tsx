'use client';
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {MediaPicker} from './media-picker';
import {MediaLibrary} from './media-library';
import styles from './product-gallery-field.module.css';

export function ProductGalleryField({id,value,locale,disabled,onChange,presentation=false}:{presentation?:boolean;id:string;value:string[];locale:'es'|'en';disabled:boolean;onChange:(photos:string[])=>void}){
 const [open,setOpen]=useState(false),es=locale==='es';
 function move(index:number,target:number){const next=[...value];next.splice(target,0,next.splice(index,1)[0]);onChange(next);}
 return <div id={id} className={styles.root} role="group" aria-label={es?'Galería de fotos':'Photo gallery'}>
  <p>{presentation?(es?'Fotos propias de esta presentación. La primera es la principal; sin fotos, se usan las del producto.':'Photos for this presentation. The first is the main image; product photos are used when empty.'):es?'La primera foto es la principal; la segunda aparece al pasar el mouse en las tarjetas. Puedes agregar hasta 40 fotos y cambiar su orden.':'The first photo is the main image; the second appears on card hover. Add up to 40 photos and change their order.'}</p>
  <ol className={styles.grid}>{value.map((url,index)=><li key={url} className={styles.card}>
   <img src={url} alt={`${es?'Foto':'Photo'} ${index+1}`} width={160} height={160}/>
   <strong>{index===0?(es?'Principal':'Main image'):`${es?'Foto':'Photo'} ${index+1}`}</strong>
   <div className={styles.actions}>
    <Button type="button" variant="outline" disabled={disabled||index===0} aria-label={`${es?'Mover antes foto':'Move photo earlier'} ${index+1}`} onClick={()=>move(index,index-1)}>←</Button>
    <Button type="button" variant="outline" disabled={disabled||index===value.length-1} aria-label={`${es?'Mover después foto':'Move photo later'} ${index+1}`} onClick={()=>move(index,index+1)}>→</Button>
    <Button type="button" variant="outline" disabled={disabled} aria-label={`${es?'Quitar foto':'Remove photo'} ${index+1}`} onClick={()=>onChange(value.filter((_,i)=>i!==index))}>{es?'Quitar':'Remove'}</Button>
   </div>
   {index>0&&<Button type="button" variant="outline" disabled={disabled} onClick={()=>move(index,0)}>{es?'Usar como principal':'Make main image'}</Button>}
  </li>)}</ol>
  {!value.length&&<p>{es?'Todavía no hay fotos. Agrega la primera desde la biblioteca.':'No photos yet. Add the first from the library.'}</p>}
  <div className={styles.toolbar}><span>{es?`${value.length} / 40 fotos`:`${value.length} / 40 photos`}</span><Button id={id+'-add'} type="button" variant="outline" disabled={disabled||value.length>=40} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>{es?'Agregar fotos':'Add photos'}</Button></div>
  {open&&!disabled&&<MediaPicker locale={locale} returnFocusId={id+'-add'} selectedCount={value.length} onClose={()=>setOpen(false)}><MediaLibrary locale={locale} initialFolder="products" selectedUrls={value} selectionFull={value.length>=40} onSelect={url=>{if(!value.includes(url)&&value.length<40)onChange([...value,url]);}}/></MediaPicker>}
 </div>;
}
