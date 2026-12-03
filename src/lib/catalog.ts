import 'server-only';
import type { Locale } from './i18n';

export interface CatalogEntry {
  id: string; locale: Locale; name: string; slug: string; summary: string | null;
  seo: { title: string | null; description: string | null; indexable: boolean };
}
export interface CatalogPage {
  data: CatalogEntry[];
  meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } };
}
export class CatalogUnavailable extends Error {}
async function request<T>(route: string, locale: Locale, query: Record<string, string> = {}): Promise<T | null> {
  const origin = process.env.STRAPI_URL;
  if (!origin) throw new CatalogUnavailable('Catalog service is not configured.');
  const url = new URL(`api/v1/catalog/${route}`, origin.endsWith('/') ? origin : `${origin}/`);
  url.search = new URLSearchParams({ locale, ...query }).toString();
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new CatalogUnavailable('Catalog request failed.');
    return await response.json() as T;
  } catch { throw new CatalogUnavailable('Catalog request failed.'); }
}
export async function products(locale: Locale, page: number, q: string, category?: string): Promise<CatalogPage> {
  const result = await request<CatalogPage>('products', locale, { page: String(page), pageSize: '12', ...(q ? { q } : {}), ...(category ? { category } : {}) });
  if (!result) throw new CatalogUnavailable('Catalog not found.');
  return result;
}
export async function categories(locale: Locale): Promise<CatalogEntry[]> {
  const result = await request<CatalogPage>('categories', locale, { pageSize: '50' });
  if (!result) throw new CatalogUnavailable('Categories not found.');
  return result.data;
}
export async function product(locale: Locale, slug: string): Promise<CatalogEntry | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return null;
  const result = await request<{ data: CatalogEntry }>(`products/${encodeURIComponent(slug)}`, locale);
  return result?.data ?? null;
}
export function publicSiteUrl(): URL | undefined {
  const value = process.env.SITE_URL;
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('SITE_URL requires HTTPS.');
  return url;
}
