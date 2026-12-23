import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { contentSlot, contentText, type WebContent } from '@/lib/web-content-shared';
import { PageHero } from './page-hero';
import { SectionDivider } from './section-divider';
import styles from './help-page.module.css';
import{FaqSearch}from'./faq-search';
import type{FaqGroup}from'@/lib/faq-search';
import{FoodDoodle}from'./food-doodle';
import doodles from'./food-doodle.module.css';

/** Published general questions and shipping answers share one public help page. */
export function HelpPage({locale,cms}:{locale:Locale;cms?:WebContent}) {
 const es=locale==='es',t=copy[locale],content=contentSlot(cms,'faq'),shipping=contentSlot(cms,'shipping');
 if(content===null&&shipping===null)return <PageHero title={t.faq}/>;
 const entries=(value:typeof content)=>(value?.items||[]).filter(item=>item.title?.trim()&&item.text?.trim()).map(item=>({title:item.title!,text:item.text!}));
 const general=es?'Productos y compras':'Products and orders';
 const groups:FaqGroup[]=[{id:'general',label:general,title:general,items:entries(content)},{id:'shipping',label:t.shipping,title:shipping?.title||t.shipping,text:shipping?.text,items:entries(shipping)}].filter(group=>group.items.length>0);
 return <div data-help-page="faq">
  <section className={`${styles.hero} ${styles.faqHero} interior-hero`}><div className={`site-container ${styles.heroInner} ${doodles.heroHeading} interior-hero-content`}>
   <FoodDoodle kind="pair"/>
   <p className={styles.eyebrow} data-hero-eyebrow>{t.faq}</p><h1>{contentText(content,'title',t.faqTitle)}</h1><p className={styles.intro} data-hero-description>{contentText(content,'text',t.faqText)}</p>
  </div></section>
  <SectionDivider from="orange" to="paper"/>
  <section className={styles.main}><div className={`site-container ${styles.layout}`}>
   <FaqSearch locale={locale} groups={groups}/>
   <aside className={styles.support} aria-label={es?'Más ayuda':'More help'}>
    <div className={styles.helpCard}><div><h2>{es?'¿Te queda alguna pregunta?':'Still have a question?'}</h2><p>{es?'Estamos aquí para ayudarte a elegir y disfrutar ARTISANO.':'We’re here to help you choose and enjoy ARTISANO.'}</p></div><Link className={`brand-cta ${styles.button}`} href={href(locale,'contact')}>{es?'Escríbenos':'Get in touch'}<span aria-hidden="true">→</span></Link></div>
    <nav className={styles.related} aria-label={es?'Información relacionada':'Related information'}><h2>{es?'También te puede ayudar':'You may also find useful'}</h2><Link href={href(locale,'ingredients')}>{t.ingredients}<span aria-hidden="true">↗</span></Link><Link href={href(locale,'stores')}>{t.stores}<span aria-hidden="true">↗</span></Link><Link href={href(locale,'shop')}>{t.shop}<span aria-hidden="true">↗</span></Link></nav>
   </aside>
  </div></section><SectionDivider from="paper" to="beige"/>
 </div>;
}
