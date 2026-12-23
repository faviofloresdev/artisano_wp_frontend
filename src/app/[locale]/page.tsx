import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomePage } from '@/components/site/home-page';
import { isLocale } from '@/lib/i18n';
import { publicSiteUrl } from '@/lib/catalog';
import { localCatalogPreview } from '@/lib/local-preview';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const origin = publicSiteUrl();
  return { title: locale === 'es' ? 'Arepas y empanadas colombianas en Florida | Artisano Bites' : 'Colombian Arepas & Empanadas in Florida | Artisano Bites', description: locale === 'es' ? 'Conoce las arepas y empanadas colombianas de Artisano Bites en Florida. Explora nuestros productos y encuentra dónde comprarlos.' : 'Explore Colombian arepas and empanadas from Artisano Bites in Florida. See our products and find where to buy them.',
    robots: localCatalogPreview() || Object.keys(await searchParams).length > 0 ? { index: false, follow: true } : undefined,
    alternates: origin ? { canonical: new URL(`/${locale}`, origin).href, languages: { es: new URL('/es', origin).href, en: new URL('/en', origin).href } } : undefined };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { category } = await searchParams;
  if (category !== undefined && (typeof category !== 'string' || category.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(category))) notFound();
  return <HomePage locale={locale} category={category} />;
}
