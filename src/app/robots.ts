import type { MetadataRoute } from 'next';
import { publicSiteUrl } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  const origin = publicSiteUrl();
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: origin ? new URL('/sitemap.xml', origin).href : undefined };
}
