import type {Facet,Selection} from '@/components/catalog/attribute-filters';
import 'server-only';
import type { Locale } from './i18n';
import { localCatalogPreview } from './local-preview';

export interface CatalogEntry {
  id: string; locale: Locale; name: string; slug: string; summary: string | null;
  seo: { title: string | null; description: string | null; indexable: boolean };
  media?: {primary:string;secondary?:string;gallery?:string[];alt:string};
  presentation?: {category?:string;units?:number};
  details?: {ingredients?:string;allergens?:string;storage?:string;preparation?:string};
  attributes?:{attributeId:string;label:string;displayValue:string}[];
  features?: {code:string;label:string;icon:string;iconImageUrl?:string;certified:boolean}[];
}
export interface CatalogPage {
  data: CatalogEntry[];
  meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number }; attributes?:Facet[];features?: {code:string;label:string;count:number}[] };
}
export class CatalogQueryInvalid extends Error {}
export class CatalogUnavailable extends Error {}
async function request<T>(route: string, locale: Locale, query: Record<string, string> = {}): Promise<T | null> {
  const origin = localCatalogPreview() ? process.env.LOCAL_CATALOG_URL : process.env.STRAPI_URL;
  if (!origin) throw new CatalogUnavailable('Catalog service is not configured.');
  const url = new URL(`api/v1/catalog/${route}`, origin.endsWith('/') ? origin : `${origin}/`);
  url.search = new URLSearchParams({ locale, ...query }).toString();
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if(response.status===400)throw new CatalogQueryInvalid('Invalid catalog query.');
    if (response.status === 404) return null;
    if (!response.ok) throw new CatalogUnavailable('Catalog request failed.');
    return await response.json() as T;
  } catch(e) { if(e instanceof CatalogQueryInvalid)throw e;throw new CatalogUnavailable('Catalog request failed.'); }
}
export async function products(locale: Locale, page: number, q: string, category?: string,features?:string[],facets?:Selection[],inStock=false,pageSize=12): Promise<CatalogPage> {
  const result = await request<CatalogPage>('products', locale, { page: String(page), pageSize: String(pageSize), ...(inStock?{inStock:'true'}:{}), ...(q ? { q } : {}), ...(category ? { category } : {}),...(features?.length?{features:features.join(',')}:{}),...(facets?.length?{facets:JSON.stringify(facets)}:{}) });
  if (!result || !Array.isArray(result.data) || !result.meta?.pagination || !Number.isSafeInteger(result.meta.pagination.total)) throw new CatalogUnavailable('Catalog not available.');
  return result;
}
export async function categories(locale: Locale): Promise<CatalogEntry[]> {
  const result = await request<CatalogPage>('categories', locale, { pageSize: '50' });
  if (!result || !Array.isArray(result.data)) throw new CatalogUnavailable('Categories not available.');
  return result.data;
}
export async function product(locale: Locale, slug: string): Promise<CatalogEntry | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return null;
  const result = await request<{ data: CatalogEntry }>(`products/${encodeURIComponent(slug)}`, locale);
  if(result===null)return null;
  if(!result.data || typeof result.data!=='object' || typeof result.data.name!=='string' || typeof result.data.slug!=='string' || !result.data.seo)throw new CatalogUnavailable('Product not available.');
  return result.data;
}
export function publicSiteUrl(): URL | undefined {
  const value = process.env.SITE_URL;
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('SITE_URL requires HTTPS.');
  return url;
}
