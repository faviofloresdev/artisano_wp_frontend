import Image from 'next/image';
import Link from 'next/link';
import type{Locale}from '@/lib/i18n';
import{copy}from '@/lib/site-copy';
import{href}from '@/lib/routes';
import{contentSlot,contentText,type WebContent}from '@/lib/web-content-shared';
import{ContactForm}from './contact-form';
import{ContactLocations}from './contact-locations';
import{SectionDivider}from './section-divider';
import{PageHero}from './page-hero';
import{SocialIcon}from './social-icon';
import{ContactChannels}from './contact-channels';
import{CardReveal}from './card-reveal';
import styles from './contact-page.module.css';

export function ContactPage({locale,cms,captchaKey=''}:{locale:Locale;cms?:WebContent;captchaKey?:string}){
 const es=locale==='es',t=copy[locale],contact=contentSlot(cms,'contact');if(contact===null)return <PageHero title={t.contact}/>;
 const social=contentSlot(cms,'social');
 const networks=['instagram','facebook'] as const;
 const image=contact?.imageUrl||'/images/products/scenes/mini-empanada-carne.jpeg';
 return <div data-contact-page>
  <section className={`interior-hero ${styles.hero}`} aria-labelledby="contact-title" data-contact-reveal="hero"><CardReveal selector=":scope > .site-container"/><Image className={styles.heroBackground} data-contact-hero-image src={image} alt={contact?.imageAlt||''} unoptimized={image.startsWith('https://')} fill priority sizes="100vw"/><div className={`site-container interior-hero-content ${styles.heroContent}`}><p className={styles.eyebrow} data-hero-eyebrow>{t.contact}</p><h1 id="contact-title">{contentText(contact,'title',t.contactTitle)}</h1><p data-hero-description>{contentText(contact,'text',t.contactText)}</p><Link className={`brand-cta ${styles.button}`} href={contact?.primaryHref||href(locale,'faq')}>{contentText(contact,'primaryLabel',es?'Ver preguntas frecuentes':'Browse frequently asked questions')}<span aria-hidden="true">↗</span></Link></div></section>
  <SectionDivider from="transparent" to="paper"/>
  <section className={styles.main}><div className={`site-container ${styles.formGrid}`} data-contact-reveal="channels"><CardReveal selector=":scope > div, :scope > aside"/><div className={styles.formCard}><p className={styles.eyebrow}>{es?'Estamos para ayudarte':'Here to help'}</p><h2>{t.formTitle}</h2><p>{es?'Cuéntanos cómo podemos ayudarte. Los campos con * son obligatorios.':'Let us know how we can help. Fields marked * are required.'}</p><ContactForm locale={locale} captchaKey={captchaKey}/></div>
   <aside className={styles.sidebar} aria-label={es?'Otros canales de contacto':'Other contact channels'}>
    <div className={styles.channel}><h2>{es?'Conversemos.':'Let’s connect.'}</h2><p>{es?'Elige cómo prefieres contactarnos.':'Choose how you’d like to get in touch.'}</p><ContactChannels locale={locale} items={contact?.items}/>{networks.map(network=>{const url=social?.items?.find(i=>i.title===network)?.url;if(!url)return null;const label=network==='instagram'?'Instagram':'Facebook';return <a key={network} className={`${styles.directAction} ${styles.socialAction}`} data-contact-social={network} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} (${es?'nueva pestaña':'new tab'})`}><SocialIcon network={network}/>{label}</a>;})}</div>
   </aside>
  </div></section>
  <SectionDivider from="paper" to="teal"/><ContactLocations locale={locale}/><SectionDivider from="teal" to="beige"/>
 </div>;
}
