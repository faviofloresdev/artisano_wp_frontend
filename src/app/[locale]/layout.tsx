import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import '../globals.css';
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html className="overflow-x-clip" lang={locale}><body className="overflow-x-clip"><a href="#content" className="skip-link">{copy[locale].skip}</a><SiteHeader locale={locale} /><main id="content">{children}</main><SiteFooter locale={locale} /></body></html>;
}
