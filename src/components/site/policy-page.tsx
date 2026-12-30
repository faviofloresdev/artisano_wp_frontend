import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{copy}from'@/lib/site-copy';
import{href}from'@/lib/routes';
import{contentSlot,type WebContent}from'@/lib/web-content-shared';
import{SectionDivider}from'./section-divider';
import styles from'./policy-page.module.css';

function PolicyText({text}:{text:string}){
 return <p>{text.split(/(https:\/\/[^\s<>]+)/g).map((part,index)=>{
  if(!part.startsWith('https://'))return part;
  try{const url=new URL(part);if(url.protocol==='https:'&&!url.username&&!url.password)return <a key={index} href={url.href} target="_blank" rel="noopener noreferrer">{part}</a>;}catch{}
  return part;
 })}</p>;
}

export function PolicyPage({locale,section,cms}:{locale:Locale;section:'privacy'|'terms';cms?:WebContent}){
 const es=locale==='es',t=copy[locale],content=contentSlot(cms,section),items=(content?.items||[]).filter(i=>i.title?.trim()&&i.text?.trim()),ready=!!content&&items.length>0;
 const title=content?.title||(section==='privacy'?(es?'Política de privacidad':'Privacy policy'):t.terms);
 return <div data-policy-page={section} data-policy-ready={ready}>
  <section className={`${styles.hero} ${section==='privacy'?styles.wine:styles.teal} interior-hero`}><div className="site-container interior-hero-content"><p className={styles.eyebrow} data-hero-eyebrow>{es?'Información de ARTISANO':'ARTISANO information'}</p><h1>{title}</h1>{content?.text&&ready&&<p className={styles.intro} data-hero-description>{content.text}</p>}</div></section>
  <SectionDivider from={section==='privacy'?'wine':'teal'} to="paper"/>
  <section className={styles.main}><div className={`site-container ${styles.layout}`}>
   <article className={styles.article} aria-label={title}>
    {ready?items.map((item,index)=><section key={index} id={'policy-section-'+(index+1)} className={styles.clause}><p className={styles.number} aria-hidden="true">{String(index+1).padStart(2,'0')}</p><h2>{item.title}</h2><PolicyText text={item.text||''}/></section>):<section className={styles.pending}><span className={styles.mark} aria-hidden="true">i</span><h2>{es?'Información en actualización':'Information being updated'}</h2><p>{es?'Estamos preparando esta información. Si tienes una consulta sobre privacidad o las condiciones de compra, puedes escribirnos.':'We are preparing this information. If you have a question about privacy or purchase terms, you can contact us.'}</p><Link className={`brand-cta ${styles.button}`} href={href(locale,'contact')}>{es?'Contactar con ARTISANO':'Contact ARTISANO'}<span aria-hidden="true">→</span></Link></section>}
   </article>
   <aside className={styles.sidebar}>
    {ready&&<nav className={styles.contents} aria-labelledby="policy-contents-title"><h2 id="policy-contents-title">{es?'En esta página':'On this page'}</h2><ol>{items.map((item,index)=><li key={index}><a href={'#policy-section-'+(index+1)}>{item.title}</a></li>)}</ol></nav>}
    <nav className={styles.related} aria-label={es?'Otras políticas y ayuda':'Other policies and help'}><h2>{es?'Información relacionada':'Related information'}</h2><Link href={href(locale,section==='privacy'?'terms':'privacy')}>{section==='privacy'?t.terms:t.privacy}<span aria-hidden="true">↗</span></Link><Link href={href(locale,'shipping')}>{t.shipping}<span aria-hidden="true">↗</span></Link><Link href={href(locale,'contact')}>{t.contact}<span aria-hidden="true">↗</span></Link></nav>
   </aside>
  </div></section><SectionDivider from="paper" to="beige"/>
 </div>;
}
