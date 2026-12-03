import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { sectionFor, href } from '@/lib/routes';
import { copy } from '@/lib/site-copy';
import { publicSiteUrl } from '@/lib/catalog';
import { ShopPage, type Search } from '@/components/catalog/shop-page';
import { InformationPage } from '@/components/site/information-page';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string; section: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, section: segment } = await params;
  if (!isLocale(locale)) return {};
  const section = sectionFor(locale, segment);
  if (!section) return {};
  const t = copy[locale]; const search = await searchParams; const origin = publicSiteUrl();
  const label = section === 'checkout' ? t.checkoutTitle : section === 'confirmation' ? t.orderTitle : t[section];
  const index = ['shop', 'faq'].includes(section) && !search.q && !search.page && !search.category;
  return { title: `${label} · ARTISANO`, robots: { index, follow: !['checkout', 'confirmation'].includes(section) },
    alternates: origin ? { canonical: new URL(href(locale, section), origin).href, languages: { es: new URL(href('es', section), origin).href, en: new URL(href('en', section), origin).href } } : undefined };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale, section: segment } = await params;
  if (!isLocale(locale)) notFound();
  const section = sectionFor(locale, segment);
  if (!section) notFound();
  return section === 'shop' ? <ShopPage locale={locale} search={await searchParams} /> : <InformationPage locale={locale} section={section} />;
}
