import Link from 'next/link';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { product, publicSiteUrl } from '@/lib/catalog';
import { isLocale, type Locale } from '@/lib/i18n';
import { href, sectionFor } from '@/lib/routes';
import { copy } from '@/lib/site-copy';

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
  const t = copy[locale];
  return <section className="site-container section-pad">
    <nav className="breadcrumbs" aria-label={locale === 'es' ? 'Ruta de navegación' : 'Breadcrumb'}><Link href={href(locale)}>{t.home}</Link><span aria-hidden="true">/</span><Link href={href(locale, 'shop')}>{t.shop}</Link><span aria-hidden="true">/</span><span>{item.name}</span></nav>
    <div className="product-detail"><div className="product-detail-image"><span>{t.noImage}</span></div><div><h1>{item.name}</h1><p className="product-summary">{item.summary ?? t.productPending}</p><div className="notice-panel">{t.salePending}</div><Link href={href(locale, 'contact')} className="text-link">{t.contact}</Link></div></div>
    <div className="product-information"><section><h2>{t.productInfo}</h2><p>{t.productPending}</p></section><section><h2>{t.allergies}</h2><p>{t.allergiesPending}</p></section><section><h2>{t.cooking}</h2><p>{t.cookingPending}</p></section><section><h2>{t.shipping}</h2><p>{t.shippingScope}</p><Link href={href(locale, 'shipping')} className="text-link">{t.shipping}</Link></section></div>
  </section>;
}
