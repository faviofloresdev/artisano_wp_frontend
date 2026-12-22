import Link from 'next/link';
import type { CatalogEntry } from '@/lib/catalog';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';
import styles from './product-detail.module.css';

function Accordion({id,title,children}:{id:string;title:string;children:React.ReactNode}) {
 return <details className={styles.accordion} data-information={id}>
  <summary>{title}<span aria-hidden="true">+</span></summary>
  <div className={styles.accordionBody}>{children}</div>
 </details>;
}
export function ProductAccordions({item,locale}:{item:CatalogEntry;locale:Locale}) {
 const t=copy[locale],details=item.details;
 return <div className={styles.accordions}>
  {details?.ingredients&&<Accordion id="ingredients" title={locale==='es'?'Ingredientes':'Ingredients'}><p>{details.ingredients}</p></Accordion>}
  {details?.allergens&&<Accordion id="allergens" title={t.allergies}><p>{details.allergens}</p></Accordion>}
  {(details?.storage||details?.preparation)&&<Accordion id="preparation" title={locale==='es'?'Conservación y preparación':'Storage and preparation'}>{details?.storage&&<p>{details.storage}</p>}{details?.preparation&&<p>{details.preparation}</p>}</Accordion>}
  <Accordion id="shipping" title={t.shipping}><p>{t.shippingScope}</p><Link href={href(locale,'shipping')} className="text-link">{t.shipping}</Link></Accordion>
 </div>;
}
