import Link from 'next/link';
import { publicSiteUrl, type CatalogEntry } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { ProductGallery } from './product-gallery';
import { ProductFeatures } from './product-features';
import { ProductAccordions } from './product-accordions';
import styles from './product-detail.module.css';
import { purchaseOffers } from '@/lib/purchase-server';
import { PurchaseBox } from '@/components/purchase/purchase-box';
import { ProductPresentation } from './product-presentation';

export async function ProductDetailPage({locale,item}:{locale:Locale;item:CatalogEntry}) {
 const t=copy[locale],details=item.details;
 const offers=await purchaseOffers(item.id,locale);
 const origin=publicSiteUrl();
 const image=item.media?.primary&&origin?new URL(item.media.primary,origin).href:undefined;
 const pricedOffers=offers.filter(offer=>offer.unitPriceMinor!==null&&offer.unitPriceMinor>=0&&offer.currency==='USD'&&offer.reason!=='NOT_CONFIGURED');
 const structuredData=origin&&item.seo.indexable&&image&&pricedOffers.length?{
  '@context':'https://schema.org','@type':'Product',name:item.name,
  description:item.seo.description||item.summary||undefined,image,
  brand:{'@type':'Brand',name:'ARTISANO'},
  offers:pricedOffers.map(offer=>({'@type':'Offer',url:new URL(href(locale,'shop',item.slug),origin).href,
   priceCurrency:'USD',price:(offer.unitPriceMinor!/100).toFixed(2),
   availability:`https://schema.org/${offer.available?'InStock':'OutOfStock'}`})),
 }:undefined;
 return <section className="site-container section-pad">
  {structuredData&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g,'\\u003c')}}/>}
  <nav className="breadcrumbs" aria-label={locale==='es'?'Ruta de navegación':'Breadcrumb'}><Link href={href(locale)}>{t.home}</Link><span aria-hidden="true">/</span><Link href={href(locale,'shop')}>{t.shop}</Link><span aria-hidden="true">/</span><span>{item.name}</span></nav>
  <ProductPresentation offers={offers}><div className={`product-detail ${styles.layout}`}>
   <ProductGallery primary={item.media?.primary||''} secondary={item.media?.secondary} gallery={item.media?.gallery} alt={item.media?.alt||item.name} locale={locale}/>
   <div className={styles.intro}>
    {item.presentation?.category&&<p className={styles.presentation}>{item.presentation.category}</p>}
    <h1>{item.name}</h1><p className="product-summary">{item.summary}</p>
    <ul className={styles.quickFacts} aria-label={locale==='es'?'Presentación':'Product information'}>{item.features?.some(feature=>feature.code==='frozen')&&<li>{locale==='es'?'Producto congelado':'Frozen product'}</li>}{offers.length>1?<li>{offers.length} {locale==='es'?'presentaciones':'sizes'}</li>:item.presentation?.units&&<li>{item.presentation.units} {locale==='es'?'unidades por empaque':'pieces per pack'}</li>}</ul>
    {!!item.attributes?.length&&<dl className={styles.attributes}>{item.attributes.map(a=><div key={a.attributeId}><dt>{a.label}</dt><dd>{a.displayValue}</dd></div>)}</dl>}
    <ProductFeatures features={item.features||[]} locale={locale}/>
    <PurchaseBox offers={offers} locale={locale}/>
    <Link href={`${href(locale,'stores')}?product=${encodeURIComponent(item.id)}`} className={`brand-cta ${styles.action}`}>{t.heroStores}<span aria-hidden="true">→</span></Link>
    <ProductAccordions item={item} locale={locale}/>
   </div>
  </div></ProductPresentation>
 </section>;
}
