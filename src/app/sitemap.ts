import type { MetadataRoute } from 'next';
import { publicSiteUrl } from '@/lib/catalog';
import { href } from '@/lib/routes';
import { locales } from '@/lib/i18n';
export const dynamic = 'force-dynamic';
// Only complete indexable route structures. Product enumeration joins publication later.
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicSiteUrl();
  if (!origin) return [];
  return locales.flatMap(locale => [undefined, 'shop', 'faq'].map(section => ({ url: new URL(href(locale, section as 'shop' | 'faq' | undefined), origin).href })));
}
