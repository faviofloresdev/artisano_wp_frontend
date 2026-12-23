import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href, type Section } from '@/lib/routes';
import { buttonVariants } from '@/components/ui/button';
import { PageHero } from './page-hero';
import {ContactPage} from './contact-page';
import { IngredientsPage } from './ingredients-page';
import { contentSlot, type WebContent } from '@/lib/web-content-shared';
import {PolicyPage} from './policy-page';
import { AboutPage } from './about-page';
import { HelpPage } from './help-page';
import { CateringPage } from './catering-page';

export function InformationPage({ locale, section, cms }: { locale: Locale; section: Exclude<Section, 'shop'>; cms?: WebContent }) {
  const t = copy[locale];
  const content=contentSlot(cms,section);
  const sectionLabel=section==='checkout'?t.checkoutTitle:section==='confirmation'?t.orderTitle:t[section];
  if(section==='about')return <AboutPage locale={locale} cms={cms}/>;
  if(section==='catering')return <CateringPage locale={locale} cms={cms}/>;
  if(section==='faq'||section==='shipping')return <HelpPage locale={locale} cms={cms}/>;
  if(section==='privacy'||section==='terms')return <PolicyPage locale={locale} section={section} cms={cms}/>;
  if(content===null&&['contact','faq'].includes(section))return <PageHero title={sectionLabel}/>;
  if(section==='contact')return <ContactPage locale={locale} cms={cms} captchaKey={process.env.RECAPTCHA_SITE_KEY||''}/>;
  if (section === 'stores') return <>
    <PageHero eyebrow={t.stores} title={t.storesTitle} text={t.storesText} tone="teal" />
    <section className="site-container section-pad"><div className="store-empty"><svg viewBox="0 0 80 90" width="76" height="90" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M40 84S9 53 9 33a31 31 0 0 1 62 0c0 20-31 51-31 51Z" /><circle cx="40" cy="33" r="11" /></svg><h2>{t.heroStores}</h2><p>{t.storesEmpty}</p><Link href={href(locale, 'contact')} className={buttonVariants({ variant: 'outline' })}>{t.contact}</Link></div></section>
  </>;
  if (section === 'ingredients') return <IngredientsPage locale={locale} cms={cms} />;
  const purchaseContent = section === 'cart' ? [t.cartTitle, t.cartEmpty, t.cartText] : section === 'checkout' ? [t.checkoutTitle, t.checkoutEmpty, t.checkoutText] : [t.orderTitle, t.orderEmpty, t.orderText];
  return <><PageHero title={purchaseContent[0]} /><section className="site-container section-pad"><div className="empty-state purchase-empty"><span className="empty-mark" aria-hidden="true">○</span><h2>{purchaseContent[1]}</h2><p>{purchaseContent[2]}</p><Link href={href(locale, 'shop')} className={buttonVariants()}>{t.heroShop}</Link></div></section></>;
}
