import Image from 'next/image';
import {Fragment} from 'react';
import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {copy} from '@/lib/site-copy';
import {href} from '@/lib/routes';
import {contentSlot,type WebContent} from '@/lib/web-content-shared';
import {PageHero} from './page-hero';
import {SectionDivider} from './section-divider';
import {SectionReveal} from './section-reveal';
import {CardReveal} from './card-reveal';
import styles from './about-page.module.css';
import {FoodDoodle} from './food-doodle';
import doodles from './food-doodle.module.css';

export function AboutPage({locale,cms}:{locale:Locale;cms?:WebContent}){
 const es=locale==='es',t=copy[locale],slot=contentSlot(cms,'about');
 if(slot===null)return <PageHero title={t.about}/>;
 const content=slot??{enabled:true,title:t.aboutHero,text:t.aboutIntro,items:[{title:t.aboutTitle,text:t.aboutText,imageUrl:'/images/products/scenes/arepa-tradicional.jpeg',imageAlt:es?'Arepas tradicionales ARTISANO':'ARTISANO traditional arepas'}]};
 const names=es?['Nuestra historia','Tradición','Dónde estamos','Nuestro equipo','Nuestros ingredientes']:['Our story','Tradition','Where to find us','Our team','Our ingredients'];
 const codes=['story','tradition','journey','people','ingredients'];
 // Keep the editorial positions intact when an unfinished section is hidden.
 const blocks=(content.items||[]).map((item,index)=>({item,index,code:codes[index]||`section-${index+1}`,label:names[index]||item.title})).filter(({item})=>item.text?.trim()||item.imageUrl?.trim());
 const heroImage=content.imageUrl||'/images/products/scenes/mini-arepa-queso.jpeg';
 return <div className={styles.page} data-about-page>
  <section className={`${styles.hero} interior-hero`} aria-labelledby="about-title">
   <Image className={styles.background} src={heroImage} alt={content.imageAlt||''} unoptimized={heroImage.startsWith('https://')} fill priority sizes="100vw"/>
   <div className={`site-container ${styles.heroContent} interior-hero-content`}><p className={styles.eyebrow} data-hero-eyebrow>{es?'Conoce ARTISANO':'Meet ARTISANO'}</p><h1 id="about-title">{content.title||t.aboutHero}</h1>{content.text&&<p className={styles.intro} data-hero-description>{content.text}</p>}<Link className={`brand-cta ${styles.primary}`} href={href(locale,'shop')}>{es?'Descubre nuestros productos':'Explore our products'}<span aria-hidden="true">→</span></Link></div>
  </section>
  <SectionDivider from="transparent" to="paper"/>
  {blocks.length>0&&<nav className={styles.index} aria-label={es?'Conoce nuestra historia':'Explore our story'}><div className="site-container">{blocks.map(({code,label})=><a key={code} href={`#about-${code}`}>{label}</a>)}</div></nav>}
  {blocks.map(({item,index,code,label},position)=>{
   const colors=['paper','orange','teal','paper','wine'] as const;
   const color=colors[index%colors.length],next=position<blocks.length-1?colors[blocks[position+1].index%colors.length]:'wine';
   return <Fragment key={code}>
    <section id={`about-${code}`} data-about-section={code} data-about-layout={code} data-reveal-children={code==='story'?true:undefined} className={`${styles.block} ${styles[color]} ${styles[code]||''}`}><div data-story-reveal={code==='story'?true:undefined} className={`site-container ${styles.blockGrid} ${index%2?styles.reversed:''} ${!item.imageUrl?styles.textOnly:''}`}>
     {item.imageUrl&&<div className={styles.photo}><Image src={item.imageUrl} alt={item.imageAlt||''} unoptimized={item.imageUrl.startsWith('https://')} width={650} height={720} sizes="(max-width:760px) 90vw, 45vw"/></div>}
     <div className={`${styles.storyCopy} ${code==='tradition'||code==='ingredients'?doodles.copyGroup:''}`}>{code==='tradition'&&<FoodDoodle kind="empanada" tone="ink"/>}{code==='ingredients'&&<FoodDoodle kind="kitchen" tone="paper"/>}<p className={styles.eyebrow}>{label}</p>{item.title&&<h2>{item.title}</h2>}{item.text&&<p>{item.text}</p>}{code==='ingredients'&&<Link className={`brand-cta ${styles.primary}`} href={href(locale,'ingredients')}>{es?'Conoce nuestros ingredientes':'Explore our ingredients'}<span aria-hidden="true">↗</span></Link>}{code==='journey'&&<Link className={`brand-cta ${styles.primary}`} href={href(locale,'stores')}>{t.stores}</Link>}</div>
     {code==='story'&&<CardReveal selector=":scope > div"/>}
    </div></section>{color!==next&&<SectionDivider from={color} to={next}/>}
   </Fragment>;
  })}
  {!blocks.length&&<SectionDivider from="paper" to="wine"/>}
  <section className={styles.visit}><div className={`site-container ${styles.visitGrid}`}><div><p className={styles.eyebrow}>ARTISANO BITES</p><h2>{es?'De nuestra receta a tu mesa.':'From our recipe to your table.'}</h2><p>{es?'Elige tus favoritos en línea o encuentra un punto de venta cerca de ti.':'Find your favorites online or discover a retail location near you.'}</p></div><div className={styles.actions}><Link className={`brand-cta ${styles.primary}`} href={href(locale,'shop')}>{t.shop}<span aria-hidden="true">→</span></Link><Link className={`brand-cta ${styles.secondary}`} href={href(locale,'stores')}>{t.stores}<span aria-hidden="true">↗</span></Link></div></div></section>
  <SectionReveal once/>
 </div>;
}
