import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import styles from'./contact-page.module.css';
import{CardReveal}from './card-reveal';
export function ContactLocations({locale}:{locale:Locale}){
 const es=locale==='es';
 return <section className={styles.locations} aria-labelledby="contact-locations-title"><div className="site-container"><div className={styles.locationHeading} data-contact-reveal="locations"><CardReveal selector=":scope > div, :scope > a"/><div><p className={styles.eyebrow}>{es?'Dónde comprar':'Where to buy'}</p><h2 id="contact-locations-title">{es?'El sabor también está cerca de ti.':'Great flavor is closer than you think.'}</h2><p>{es?'Explora nuestros puntos de venta y consulta el surtido de cada local.':'Explore our retailers and check the assortment at each store.'}</p></div><Link className={`brand-cta ${styles.button}`} href={href(locale,'stores')}>{es?'Ver todos los locales':'View all retail locations'}<span aria-hidden="true">→</span></Link></div>

 </div></section>;
}
