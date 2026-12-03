import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href, type Section } from '@/lib/routes';
import { buttonVariants } from '@/components/ui/button';
import { PageHero } from './page-hero';
import { ContactForm } from './contact-form';
import { FoodArt } from './food-art';

export function InformationPage({ locale, section }: { locale: Locale; section: Exclude<Section, 'shop'> }) {
  const t = copy[locale];
  if (section === 'contact') return <>
    <PageHero eyebrow={t.contact} title={t.contactTitle} text={t.contactText}><Link href={href(locale, 'faq')} className="text-link">{t.contactFaq} {t.faq}</Link></PageHero>
    <section className="site-container section-pad contact-section"><div><h2>{t.formTitle}</h2><p>{locale === 'es' ? 'Los campos con * son obligatorios.' : 'Fields marked * are required.'}</p></div><ContactForm locale={locale} /></section>
    <section className="site-container contact-details"><h2>{t.contactData}</h2><p>{t.contactPending}</p><Link href={href(locale, 'stores')} className="text-link">{t.stores}</Link></section>
  </>;
  if (section === 'stores') return <>
    <PageHero eyebrow={t.stores} title={t.storesTitle} text={t.storesText} tone="teal" />
    <section className="site-container section-pad"><div className="store-empty"><svg viewBox="0 0 80 90" width="76" height="90" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M40 84S9 53 9 33a31 31 0 0 1 62 0c0 20-31 51-31 51Z" /><circle cx="40" cy="33" r="11" /></svg><h2>{t.heroStores}</h2><p>{t.storesEmpty}</p><Link href={href(locale, 'contact')} className={buttonVariants({ variant: 'outline' })}>{t.contact}</Link></div></section>
  </>;
  if (section === 'about') return <>
    <PageHero eyebrow={t.about} title={t.aboutHero} text={t.aboutIntro} />
    <section className="site-container section-pad editorial-grid"><div><h2>{t.aboutTitle}</h2><p>{t.storyPending}</p><Link href={href(locale, 'shop')} className="text-link">{t.heroShop}</Link></div><FoodArt /></section>
    <section className="story-strip"><div className="site-container"><h2>{t.ingredientsTitle}</h2><p>{t.ingredientsText}</p><Link href={href(locale, 'ingredients')} className="text-link">{t.ingredients}</Link></div></section>
  </>;
  if (section === 'ingredients') return <>
    <PageHero eyebrow={t.ingredients} title={t.ingredientsTitle} text={t.ingredientsIntro} tone="teal" />
    <section className="site-container section-pad reading-width"><h2>{t.ingredients}</h2><p>{t.ingredientsPending}</p><Link href={href(locale, 'shop')} className={buttonVariants()}>{t.heroShop}</Link></section>
  </>;
  if (section === 'faq') {
    const questions = locale === 'es' ? [
      ['¿Dónde entregan?', 'Las entregas se limitarán inicialmente a zonas habilitadas de Florida. La cobertura se comprobará antes de pagar.'],
      ['¿Los productos son congelados?', 'Sí. Necesitan conservación y embalaje adecuados. Consulta la información específica de cada presentación.'],
      ['¿Qué incluye cada empaque?', 'Las unidades, el peso y la presentación se indicarán en la ficha de cada producto.'],
      ['¿Cómo conozco los ingredientes y alérgenos?', 'Consulta la sección de ingredientes y alérgenos de la ficha. La información pendiente se identificará antes de habilitar su compra.'],
      ['¿Cómo se prepara cada producto?', 'Cada ficha incluirá sus instrucciones validadas de preparación. No todas las presentaciones se preparan igual.'],
      ['¿Puedo comprar si no hay stock?', 'No. La compra solo se permitirá cuando haya disponibilidad suficiente.'],
      ['¿Dónde encuentro ARTISANO en tiendas físicas?', 'La sección Dónde comprar mostrará los puntos de venta con direcciones verificadas.'],
    ] : [
      ['Where do you deliver?', 'Deliveries will initially be limited to eligible areas of Florida. Coverage will be checked before payment.'],
      ['Are the products frozen?', 'Yes. They require appropriate storage and packaging. Check the information for each product size.'],
      ['What is included in each pack?', 'Units, weight and product size will be shown on each product page.'],
      ['Where can I find ingredients and allergens?', 'Check the ingredients and allergens section on the product page. Missing information will be identified before purchasing is enabled.'],
      ['How do I prepare each product?', 'Each product page will include verified cooking instructions. Preparation can vary between product sizes.'],
      ['Can I buy an out-of-stock product?', 'No. Purchases will only be allowed when sufficient stock is available.'],
      ['Where can I find ARTISANO in physical stores?', 'Our Where to buy page will list retail locations with verified addresses.'],
    ];
    return <><PageHero eyebrow={t.faq} title={t.faqTitle} text={t.faqText} /><section className="site-container section-pad faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}<div className="faq-contact"><h2>{t.contactText}</h2><Link href={href(locale, 'contact')} className={buttonVariants()}>{t.contact}</Link></div></section></>;
  }
  if (section === 'shipping') return <>
    <PageHero eyebrow={t.shipping} title={t.shippingTitle} text={t.shippingText} />
    <section className="site-container section-pad reading-width"><h2>{t.shippingFlorida}</h2><p>{t.shippingScope}</p><div className="notice-panel"><p>{t.policyPending}</p></div><Link href={href(locale, 'contact')} className="text-link">{t.contact}</Link></section>
  </>;
  if (section === 'privacy' || section === 'terms') return <>
    <PageHero title={section === 'privacy' ? t.privacy : t.terms} />
    <section className="site-container section-pad reading-width"><div className="notice-panel"><h2>{t.pendingTitle}</h2><p>{t.policyPending}</p></div><Link href={href(locale, 'contact')} className="text-link">{t.contact}</Link></section>
  </>;
  const content = section === 'cart' ? [t.cartTitle, t.cartEmpty, t.cartText] : section === 'checkout' ? [t.checkoutTitle, t.checkoutEmpty, t.checkoutText] : [t.orderTitle, t.orderEmpty, t.orderText];
  return <><PageHero title={content[0]} /><section className="site-container section-pad"><div className="empty-state purchase-empty"><span className="empty-mark" aria-hidden="true">○</span><h2>{content[1]}</h2><p>{content[2]}</p><Link href={href(locale, 'shop')} className={buttonVariants()}>{t.heroShop}</Link></div></section></>;
}
