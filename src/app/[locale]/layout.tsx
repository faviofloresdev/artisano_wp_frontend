import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { siteIcons } from '@/lib/site-icons';
import { isLocale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import '../globals.css';
import { webContent } from '@/lib/web-content';
import { contentSlot } from '@/lib/web-content-shared';
import { CartProvider } from '@/components/purchase/cart-provider';
import { CookiePreferences } from '@/components/site/cookie-preferences';
import { RecaptchaPresence } from '@/components/site/recaptcha-presence';
export const metadata: Metadata = { icons: siteIcons };
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cms = await webContent(locale);
  return <html className="overflow-x-clip" lang={locale}><body className="overflow-x-clip"><CartProvider locale={locale}><a href="#content" className="skip-link">{copy[locale].skip}</a><SiteHeader locale={locale} content={contentSlot(cms,'header')} /><main id="content">{children}</main><SiteFooter locale={locale} cms={cms} /><CookiePreferences locale={locale}/><RecaptchaPresence siteKey={process.env.RECAPTCHA_SITE_KEY||''}/></CartProvider></body></html>;
}
