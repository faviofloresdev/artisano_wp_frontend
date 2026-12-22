import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { product, publicSiteUrl } from '@/lib/catalog';
import { isLocale, type Locale } from '@/lib/i18n';
import { href, sectionFor } from '@/lib/routes';
import { ProductDetailPage } from '@/components/catalog/product-detail-page';

export const dynamic = 'force-dynamic';
const load = cache((locale: Locale, slug: string) => product(locale, slug));
type Props = { params: Promise<{ locale: string; section: string; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, section, slug } = await params;
  if (!isLocale(locale) || sectionFor(locale, section) !== 'shop') return {};
  const item = await load(locale, slug).catch(() => null);
  if (!item) return { robots: { index: false, follow: false } };
  const origin = publicSiteUrl();
  return { title: `${item.seo.title ?? item.name} · ARTISANO`, description: item.seo.description ?? item.summary ?? undefined, robots: { index: item.seo.indexable, follow: true }, alternates: origin ? { canonical: new URL(href(locale, 'shop', item.slug), origin).href } : undefined };
}
export default async function Page({ params }: Props) {
  const { locale, section, slug } = await params;
  if (!isLocale(locale) || sectionFor(locale, section) !== 'shop') notFound();
  const item = await load(locale, slug);
  if (!item) notFound();
  return <ProductDetailPage locale={locale} item={item}/>;
}
