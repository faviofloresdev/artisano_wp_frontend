import Link from 'next/link';
import type{Locale} from '@/lib/i18n';
import{href} from '@/lib/routes';
import{copy} from '@/lib/site-copy';
import{contentSlot,type WebContent} from '@/lib/web-content-shared';
import{storeLocations} from '@/lib/stores';
import{product} from '@/lib/catalog';
import{SectionDivider} from './section-divider';
import{StoresDirectory} from './stores-directory';
import{PageHero} from './page-hero';
import styles from './stores-page.module.css';
import{FoodDoodle}from'./food-doodle';
import doodles from'./food-doodle.module.css';

export async function StoresPage({locale,cms,browserKey='',initialProduct='all'}:{locale:Locale;cms:WebContent;browserKey?:string;initialProduct?:string}){
 const es=locale==='es',t=copy[locale],content=contentSlot(cms,'stores');
 if(content===null)return <PageHero title={t.stores}/>;
 const stores=storeLocations(content?.items);
 const assigned=[...new Map(stores.flatMap(s=>s.products||[]).map(p=>[p.id,p])).values()];
 const productImages:Record<string,string>={};
 // Reuse published catalog media without changing the CMS contract or duplicating photos.
 for(let offset=0;offset<assigned.length;offset+=4){
  const batch=assigned.slice(offset,offset+4),results=await Promise.allSettled(batch.map(p=>product(locale,p.slug)));
  results.forEach((result,index)=>{if(result.status==='fulfilled'&&result.value?.media?.primary)productImages[batch[index].id]=result.value.media.primary;});
 }
 return <div data-stores-page><section className={`interior-hero ${styles.hero}`}><div className={`site-container interior-hero-content ${styles.heroGrid}`}><div><p className={styles.eyebrow} data-hero-eyebrow>{t.stores}</p><h1>{content?.title||t.storesTitle}</h1><p data-hero-description>{content?.text||t.storesText}</p></div><div className={`interior-hero-visual ${styles.heroArt}`} aria-hidden="true"><svg viewBox="0 0 260 240" fill="none"><path d="m20 105 70-30 80 30 70-30v125l-70 25-80-25-70 25V105Z" fill="#fffaf1"/><path d="M90 75v125m80-95v120" stroke="#e2d3b8" strokeWidth="3"/><path d="M137 166s-43-45-43-70a43 43 0 0 1 86 0c0 25-43 70-43 70Z" fill="#a10f22"/><circle cx="137" cy="94" r="15" fill="#fffaf1"/><path d="m45 38 8 8m-9 11 11-2m146 104 8 8m-1-25 10-3" stroke="#fffaf1" strokeWidth="5" strokeLinecap="round"/></svg></div></div></section><SectionDivider from="orange" to="paper"/>
  <StoresDirectory locale={locale} stores={stores} browserKey={browserKey} retailers={cms.retailers||[]} products={cms.storeProducts||[]} initialProduct={initialProduct} productImages={productImages}/>
  <SectionDivider from="paper" to="wine"/><section className={styles.cta}><div className={`site-container ${styles.ctaGrid}`}><div className={doodles.copyGroup}><FoodDoodle kind="serving" tone="paper"/><h2>{es?'¿Prefieres elegir desde casa?':'Prefer to shop from home?'}</h2><p>{es?'Descubre las presentaciones y encuentra tus favoritos en nuestra tienda.':'Explore our products and find your favorites in our online shop.'}</p></div><Link className={`brand-cta ${styles.primary}`} href={href(locale,'shop')}>{es?'Ir a la tienda':'Shop online'}<span aria-hidden="true">→</span></Link></div></section>
 </div>;
}
