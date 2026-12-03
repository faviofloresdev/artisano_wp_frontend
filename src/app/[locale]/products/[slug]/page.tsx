import { notFound, permanentRedirect } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { href } from '@/lib/routes';
export default async function LegacyProduct({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || slug.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  permanentRedirect(href(locale, 'shop', slug));
}
