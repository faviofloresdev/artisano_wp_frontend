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
import {ConnectionNotice,ServiceState} from '@/components/site/service-state';
import { GoogleAnalytics } from '@/components/site/google-analytics';
import { analyticsId } from '@/lib/google-analytics';
export const metadata: Metadata = { icons: siteIcons };
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return <html lang="es"><body>{children}</body></html>;
  const cms = await webContent(locale);
  const measurementId = analyticsId(process.env.GOOGLE_ANALYTICS_ID);
  return <html className="overflow-x-clip" lang={locale}><body className="overflow-x-clip"><CartProvider locale={locale}><a href="#content" className="skip-link">{copy[locale].skip}</a><ConnectionNotice locale={locale}/><SiteHeader locale={locale} content={contentSlot(cms,'header')} /><main id="content">{cms.unavailable?<ServiceState locale={locale}/>:children}</main><SiteFooter locale={locale} cms={cms} /><CookiePreferences locale={locale} analyticsAvailable={!!measurementId}/>{measurementId && <GoogleAnalytics id={measurementId}/>}</CartProvider></body></html>;
}
