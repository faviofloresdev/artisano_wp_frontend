'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import styles from './product-detail.module.css';
import {useProductPresentation} from './product-presentation';

export function ProductGallery({primary,secondary,gallery,alt,locale}:{primary:string;secondary?:string;gallery?:string[];alt:string;locale:'es'|'en'}) {
 const selection=useProductPresentation(),media=selection?.offer?.media;
 return <GalleryPhotos key={selection?.selected||'product'} primary={media?.primary||primary} secondary={media?undefined:secondary} gallery={media?.gallery.length?media.gallery:gallery} alt={media?.alt||alt} locale={locale}/>;
}
function GalleryPhotos({primary,secondary,gallery,alt,locale}:{primary:string;secondary?:string;gallery?:string[];alt:string;locale:'es'|'en'}){
 const photos=[...new Set(gallery?.length?gallery:[primary,...(secondary?[secondary]:[])])];
 const [selection,setSelection]=useState(primary),src=photos.includes(selection)?selection:photos[0]||primary;
 const surface=useRef<HTMLButtonElement>(null),[zoomed,setZoomed]=useState(false);
 const [imageRatio,setImageRatio]=useState({src:'',value:1});
 function point(event:React.PointerEvent<HTMLButtonElement>){const rect=event.currentTarget.getBoundingClientRect();event.currentTarget.style.setProperty('--zoom-x',`${Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100))}%`);event.currentTarget.style.setProperty('--zoom-y',`${Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100))}%`);}
 if(!src)return <div className={styles.photo} data-product-gallery><span>{locale==='es'?'Imagen no disponible':'Image unavailable'}</span></div>;
 return <div className={styles.gallery} data-product-gallery>
  <div className={styles.photo} style={{aspectRatio:imageRatio.src===src?imageRatio.value:1}}><button ref={surface} className={styles.zoomSurface} data-product-zoom data-zoomed={zoomed} type="button" aria-pressed={zoomed} aria-label={locale==='es'?'Zoom de la foto del producto':'Product photo zoom'} onPointerEnter={e=>{if(e.pointerType==='mouse'){point(e);setZoomed(true);}}} onPointerMove={e=>{if(e.pointerType==='mouse')point(e);}} onPointerLeave={e=>{if(e.pointerType==='mouse')setZoomed(false);}} onClick={()=>setZoomed(v=>!v)} onKeyDown={e=>{if(e.key==='Escape')setZoomed(false);}}><Image src={src} alt={alt} onLoad={event=>{const image=event.currentTarget;if(image.naturalWidth>0&&image.naturalHeight>0)setImageRatio({src,value:image.naturalWidth/image.naturalHeight});}} fill priority sizes={zoomed?'(max-width:760px) 210vw, 100vw':'(max-width:760px) 95vw, 45vw'} unoptimized={src.startsWith('https://')}/><span className={styles.zoomOpen} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="6"/><path d={zoomed?'m15 15 6 6M7 10h6':'m15 15 6 6M7 10h6m-3-3v6'}/></svg></span></button></div>
  {photos.length>1&&<div className={styles.thumbnails} role="group" aria-label={locale==='es'?'Fotos del producto':'Product photos'}>{photos.map((photo,index)=><button key={photo} type="button" aria-pressed={src===photo} aria-label={`${locale==='es'?'Ver foto':'View photo'} ${index+1}`} onClick={()=>{setSelection(photo);setZoomed(false);surface.current?.style.setProperty('--zoom-x','50%');surface.current?.style.setProperty('--zoom-y','50%');}}><Image src={photo} alt="" width={72} height={72} unoptimized={photo.startsWith('https://')}/></button>)}</div>}
 </div>;
}
