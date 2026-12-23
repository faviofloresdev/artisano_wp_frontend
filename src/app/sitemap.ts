import type { MetadataRoute } from 'next';
import { products, publicSiteUrl, type CatalogEntry } from '@/lib/catalog';
import { href, type Section } from '@/lib/routes';
import { locales, type Locale } from '@/lib/i18n';
import { webContent } from '@/lib/web-content';
import { contentSlot } from '@/lib/web-content-shared';
import { storeLocations } from '@/lib/stores';
import { localCatalogPreview } from '@/lib/local-preview';

export const dynamic = 'force-dynamic';
const productPageSize = 50;
const maxProductsPerLocale = 24000;

async function indexableProducts(locale: Locale): Promise<CatalogEntry[]> {
  if (localCatalogPreview()) return [];
  const entries: CatalogEntry[] = [];
  try {
    for (let page = 1; page <= Math.ceil(maxProductsPerLocale / productPageSize); page++) {
      const result = await products(locale, page, '', undefined, undefined, undefined, false, productPageSize);
      entries.push(...result.data.filter(item => item.seo.indexable));
      if (page >= result.meta.pagination.pageCount) return entries;
    }
  } catch {
    // A failed catalog request must not produce a partial product sitemap.
    return [];
  }
  return [];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicSiteUrl();
  if (!origin) return [];

  const productLists = await Promise.all(locales.map(indexableProducts));
  const translatedProducts = new Map<string, Partial<Record<Locale, CatalogEntry>>>();
  for (const list of productLists) for (const item of list) {
    const variants = translatedProducts.get(item.id) ?? {};
    variants[item.locale] = item;
    translatedProducts.set(item.id, variants);
  }

  const pagesByLocale = await Promise.all(locales.map(async locale => {
    const cms = await webContent(locale);
    const contactReady = !!contentSlot(cms, 'contact')?.text?.trim() && !storeLocations(contentSlot(cms, 'stores')?.items).some(store => store.isSample);
    const faqReady = ['faq', 'shipping'].some(key => contentSlot(cms, key)?.items?.some(item => item.title?.trim() && item.text?.trim()));
    const storesReady = storeLocations(contentSlot(cms, 'stores')?.items).some(store => !store.isSample);
    const sections: (Section | undefined)[] = [undefined, 'shop', ...(contentSlot(cms, 'catering') ? ['catering' as const] : []), ...(faqReady ? ['faq' as const] : []), ...(contactReady ? ['contact' as const] : []), ...(storesReady ? ['stores' as const] : [])];
    return sections.map(section => ({ locale, section }));
  }));
  const indexablePages = pagesByLocale.flat();
  const pageUrls = new Set(indexablePages.map(({ locale, section }) => new URL(href(locale, section), origin).href));
  const pages: MetadataRoute.Sitemap = indexablePages.map(({ locale, section }) => {
    const url = new URL(href(locale, section), origin).href;
    const alternatives = Object.fromEntries(locales.flatMap(other => {
      const translated = new URL(href(other, section), origin).href;
      return pageUrls.has(translated) ? [[other, translated]] : [];
    }));
    return { url, ...(Object.keys(alternatives).length === locales.length ? { alternates: { languages: alternatives } } : {}) };
  });

  const productPages: MetadataRoute.Sitemap = [];
  for (const variants of translatedProducts.values()) for (const locale of locales) {
    const item = variants[locale];
    if (!item) continue;
    productPages.push({
      url: new URL(href(locale, 'shop', item.slug), origin).href,
      ...(variants.es && variants.en ? { alternates: { languages: {
        es: new URL(href('es', 'shop', variants.es.slug), origin).href,
        en: new URL(href('en', 'shop', variants.en.slug), origin).href,
      } } } : {}),
    });
  }
  return [...pages, ...productPages];
}
