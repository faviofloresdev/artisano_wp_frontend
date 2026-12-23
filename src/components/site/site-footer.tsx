import { BrandLogo } from './brand-logo';
import { NewsletterForm } from './newsletter-form';
import Link from 'next/link';
import { copy } from '@/lib/site-copy';
import { href, type Section } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';
import { instagramProfile, facebookProfile } from '@/content/home-social';
import { SocialIcon } from './social-icon';
import { CookieSettingsButton } from './cookie-preferences';
import { contentSlot, contentText, type WebContent } from '@/lib/web-content-shared';

export function SiteFooter({ locale, cms }: { locale: Locale; cms?: WebContent }) {
  const t = copy[locale];
  const content=contentSlot(cms,'footer'),social=contentSlot(cms,'social');
  const facebook=social===undefined?facebookProfile:social?.items?.find(item=>item.title?.toLowerCase()==='facebook')?.url;
  const instagram=social===undefined?instagramProfile:social?.items?.find(item=>item.title?.toLowerCase()==='instagram')?.url;
  const link = (section: Section, label: string) => <Link key={section} href={href(locale, section)}>{label}</Link>;
  return <footer className="site-footer"><div className="site-container">
    <div className="footer-grid">
      <div className="footer-brand"><BrandLogo className="footer-logo" src={content?.imageUrl || undefined} alt={content?.imageAlt || undefined} /><div className="footer-brand-content"><p>{contentText(content,'text',t.footerText)}</p>
        <div className="footer-social" role="group" aria-label={locale === 'es' ? 'Redes sociales de ARTISANO' : 'ARTISANO social media'}>
          {facebook ? <a href={facebook} target="_blank" rel="noopener noreferrer" aria-label={locale === 'es' ? 'ARTISANO en Facebook (nueva pestaña)' : 'ARTISANO on Facebook (new tab)'}><SocialIcon network="facebook" /></a> : <span className="footer-social-pending" role="img" aria-label={locale === 'es' ? 'Facebook: enlace pendiente' : 'Facebook: link pending'} title={locale === 'es' ? 'Facebook: enlace pendiente' : 'Facebook: link pending'}><SocialIcon network="facebook" /></span>}
          {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label={locale === 'es' ? 'ARTISANO en Instagram (nueva pestaña)' : 'ARTISANO on Instagram (new tab)'}><SocialIcon network="instagram" /></a>}
        </div>
      </div></div>
      <nav className="footer-discover" aria-labelledby="footer-discover-title"><h2 id="footer-discover-title">{t.discover}</h2>{link('shop', t.shop)}{link('catering', t.catering)}{link('stores', t.stores)}{link('about', t.about)}{link('ingredients', t.ingredients)}</nav>
      <nav className="footer-help" aria-labelledby="footer-help-title"><h2 id="footer-help-title">{t.help}</h2>{link('faq', t.faq)}{link('contact', t.contact)}</nav>
      {content!==null && <NewsletterForm locale={locale} content={content} captchaKey={process.env.RECAPTCHA_SITE_KEY || ''} />}
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} ARTISANO</span><div>{link('privacy', t.privacy)}{link('terms', t.terms)}<CookieSettingsButton locale={locale}/></div><span>{locale === 'es' ? 'Hecho para compartir.' : 'Made for sharing.'}</span></div>
  </div></footer>;
}
