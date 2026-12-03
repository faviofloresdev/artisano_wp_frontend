import type { MetadataRoute } from 'next';
import { publicSiteUrl } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  const origin = publicSiteUrl();
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/es/carrito', '/en/cart', '/es/checkout', '/en/checkout', '/es/pedido', '/en/order'] }, sitemap: origin ? new URL('/sitemap.xml', origin).href : undefined };
}
