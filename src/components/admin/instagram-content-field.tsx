'use client';
import {useEffect,useState} from 'react';
import {instagramInputUrl} from '@/lib/instagram-post';
import {InstagramPosts} from '@/components/site/instagram-posts';

export function InstagramContentField({id,value,onChange,disabled,locale}:{id:string;value:string;onChange:(value:string)=>void;disabled:boolean;locale:'es'|'en'}){
 const [previewUrl,setPreviewUrl]=useState<string|null>(null),[touched,setTouched]=useState(false);
 const url=instagramInputUrl(value),es=locale==='es';
 useEffect(()=>{setPreviewUrl(null);if(!url)return;const timer=setTimeout(()=>setPreviewUrl(url),600);return()=>clearTimeout(timer);},[url]);
 const error=es?'Pega el enlace de una publicación o reel de Instagram, o su código de inserción completo. Agrega una sola publicación por elemento.':'Paste an Instagram post or reel URL, or its full embed code. Add one post per item.';
 return <><div className="form-field instagram-post-input" style={{minWidth:0}}>
  <label htmlFor={id}>{es?'Pega aquí el embed o enlace de Instagram':'Paste the Instagram embed code or link here'}</label>
  <textarea data-instagram-input id={id} rows={3} required maxLength={30000} disabled={disabled} value={value} placeholder={'https://www.instagram.com/p/…/ o <blockquote …>'} aria-describedby={id+'-help'+(touched&&!url?' '+id+'-error':'')} aria-invalid={touched&&!url||undefined}
   onChange={e=>{e.target.setCustomValidity('');setTouched(false);onChange(e.target.value);}}
   onBlur={e=>{setTouched(true);e.target.setCustomValidity(url?'':error);}}
   onInvalid={e=>{setTouched(true);e.currentTarget.setCustomValidity(error);}}/>
  <small id={id+'-help'} className="management-field-hint">{es?'Acepta enlace o embed de una publicación pública.':'Accepts a public post URL or embed code.'}</small>
  {touched&&!url&&<p id={id+'-error'} role="alert">{error}</p>}
 </div><aside className="instagram-post-preview" data-instagram-admin-preview data-preview-url={previewUrl===url?url||'':''} aria-label={es?'Vista previa de la publicación':'Post preview'}><h3>{es?'Vista previa':'Preview'}</h3>{previewUrl&&previewUrl===url?<div className="instagram-preview-scale"><InstagramPosts key={previewUrl} posts={[{url:previewUrl}]} locale={locale}/></div>:<p className="management-field-hint" role="status">{url?(es?'Actualizando…':'Updating…'):(es?'Pega una publicación para verla aquí.':'Paste a post to preview it here.')}</p>}</aside></>;
}
