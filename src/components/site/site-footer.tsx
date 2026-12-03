import Image from 'next/image';
import Link from 'next/link';
import { copy } from '@/lib/site-copy';
import { href, type Section } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const link = (section: Section, label: string) => <Link key={section} href={href(locale, section)}>{label}</Link>;
  return <footer className="site-footer"><div className="site-container">
    <div className="footer-grid">
      <div><Image src="/brand/artisano-wordmark.png" alt="ARTISANO" width={819} height={273} className="wordmark" /><p>{t.footerText}</p></div>
      <div><h2>{t.discover}</h2>{link('shop', t.shop)}{link('stores', t.stores)}{link('about', t.about)}{link('ingredients', t.ingredients)}</div>
      <div><h2>{t.help}</h2>{link('faq', t.faq)}{link('shipping', t.shipping)}{link('contact', t.contact)}</div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} ARTISANO</span><div>{link('privacy', t.privacy)}{link('terms', t.terms)}</div><span>{locale === 'es' ? 'Hecho para compartir.' : 'Made for sharing.'}</span></div>
  </div></footer>;
}
