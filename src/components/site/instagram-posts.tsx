'use client';
import {useEffect,useRef,useState} from 'react';
import {useExternalConsent} from './cookie-preferences';
import {openCookieSettings} from '@/lib/cookie-consent';
import {instagramPostUrl} from '@/lib/instagram-post';
import styles from './instagram-posts.module.css';

declare global{interface Window{instgrm?:{Embeds?:{process:()=>void}}}}
let scriptPromise:Promise<void>|null=null;
function loadInstagram(){
 if(window.instgrm?.Embeds)return Promise.resolve();
 if(scriptPromise)return scriptPromise;
 scriptPromise=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.async=true;script.src='https://www.instagram.com/embed.js';script.dataset.artisanoInstagram='true';
  const timer=window.setTimeout(()=>{script.remove();reject(Error('Instagram unavailable'));},12000);
  script.onload=()=>{clearTimeout(timer);window.instgrm?.Embeds?resolve():reject(Error('Instagram unavailable'));};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Instagram unavailable'));};
  document.body.appendChild(script);
 }).catch(error=>{scriptPromise=null;throw error;});
 return scriptPromise;
}
type Post={url:string;title?:string};
export function InstagramPosts({posts,locale}:{posts:Post[];locale:'es'|'en'}){
 const allowed=useExternalConsent(),seen=new Set<string>(),grid=useRef<HTMLDivElement>(null),[active,setActive]=useState(0);
 const valid=posts.flatMap(post=>{const url=instagramPostUrl(post.url);if(!url||seen.has(url))return[];seen.add(url);return[{...post,url}];});
 if(!valid.length)return null;
 function move(direction:number){const node=grid.current;if(!node)return;const cards=[...node.children] as HTMLElement[];const next=Math.max(0,Math.min(cards.length-1,active+direction));node.scrollTo({left:cards[next].offsetLeft-cards[0].offsetLeft,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 return <div data-instagram-posts>
  {!allowed&&<div className={styles.consent}><p>{locale==='es'?'Para ver las publicaciones aquí, permite el contenido externo de Instagram.':'Allow external Instagram content to view these posts here.'}</p><button type="button" className="brand-cta" onClick={openCookieSettings}>{locale==='es'?'Preferencias de cookies':'Cookie preferences'}</button></div>}
  {valid.length>1&&<div className={styles.mobileControls} data-instagram-controls><span aria-live="polite">{Math.min(active+1,valid.length)} / {valid.length}</span><div><button type="button" aria-label={locale==='es'?'Publicación anterior':'Previous post'} disabled={active===0} onClick={()=>move(-1)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><button type="button" aria-label={locale==='es'?'Siguiente publicación':'Next post'} disabled={active>=valid.length-1} onClick={()=>move(1)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div></div>}
  <div ref={grid} className={styles.grid} data-instagram-grid role="region" aria-label={locale==='es'?'Publicaciones de Instagram':'Instagram posts'} tabIndex={0} onKeyDown={e=>{if(e.target===e.currentTarget&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}}} onScroll={e=>{const node=e.currentTarget,cards=[...node.children] as HTMLElement[];if(cards.length)setActive(cards.reduce((closest,card,index)=>Math.abs(card.offsetLeft-cards[0].offsetLeft-node.scrollLeft)<Math.abs(cards[closest].offsetLeft-cards[0].offsetLeft-node.scrollLeft)?index:closest,0));}}>{valid.map((post,index)=><InstagramPost key={post.url} post={post} index={index} allowed={allowed} locale={locale}/>)}</div>
 </div>;
}
function InstagramPost({post,index,allowed,locale}:{post:Post;index:number;allowed:boolean;locale:'es'|'en'}){
 const root=useRef<HTMLElement>(null),mount=useRef<HTMLDivElement>(null),[near,setNear]=useState(false),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[attempt,setAttempt]=useState(0),es=locale==='es';
 useEffect(()=>{const node=root.current;if(!node)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setNear(true);observer.disconnect();}},{rootMargin:'200px'});observer.observe(node);return()=>observer.disconnect();},[]);
 useEffect(()=>{
  const node=mount.current;if(!node)return;node.replaceChildren();
  if(!allowed||!near)return;
  let alive=true;setStatus('loading');
  const quote=document.createElement('blockquote');quote.className='instagram-media';quote.dataset.instgrmPermalink=post.url;quote.dataset.instgrmVersion='14';
  const link=document.createElement('a');link.href=post.url;link.textContent=es?'Ver publicación en Instagram':'View post on Instagram';quote.appendChild(link);node.appendChild(quote);
  const observer=new MutationObserver(()=>{const frame=node.querySelector('iframe');if(frame){const title=post.title||(es?`Publicación de ARTISANO ${index+1}`:`ARTISANO post ${index+1}`);if(frame.title!==title)frame.title=title;if(frame.getBoundingClientRect().height>100&&getComputedStyle(frame).display!=='none'){setStatus('ready');clearTimeout(timer);observer.disconnect();}}});
  const timer=window.setTimeout(()=>{if(alive){setStatus('error');node.replaceChildren();}},15000);
  observer.observe(node,{childList:true,subtree:true,attributes:true});
  void loadInstagram().then(()=>{if(alive)window.instgrm?.Embeds?.process();}).catch(()=>{if(alive){setStatus('error');node.replaceChildren();}});
  return()=>{alive=false;clearTimeout(timer);observer.disconnect();node.replaceChildren();};
 },[allowed,near,attempt,post.url,post.title,es,index]);
 return <article ref={root} className={styles.card} data-instagram-post data-state={allowed?status:'consent'}>
  <div ref={mount} className={styles.embed} hidden={!allowed||status==='error'} />
  {(!allowed||status!=='ready')&&<div className={styles.placeholder}>
   <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/></svg>
   <p role="status">{!allowed?(post.title||'Instagram'):status==='error'?(es?'No se pudo cargar esta publicación.':'This post could not be loaded.'):(es?'Cargando publicación…':'Loading post…')}</p>
   {allowed&&status==='error'&&<button type="button" className={styles.retry} onClick={()=>setAttempt(v=>v+1)}>{es?'Reintentar':'Retry'}</button>}
  </div>}
  {(!allowed||status==='error')&&<a data-instagram-fallback className={styles.link} href={post.url} target="_blank" rel="noopener noreferrer">{es?'Ver en Instagram':'View on Instagram'}<span className="sr-only">{es?' (nueva pestaña)':' (new tab)'}</span></a>}
 </article>;
}
