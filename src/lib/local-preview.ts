import 'server-only';
import type { Locale } from './i18n';

const previewPresentations = [
  {image:'arepa-tradicional',category:'arepas',count:10},
  {image:'empanada-carne',category:'empanadas',count:6},
  {image:'arepa-queso',category:'arepas',count:4},
  {image:'empanada-pollo',category:'empanadas',count:6},
  {image:'mini-arepa-queso',category:'arepas',count:10},
  {image:'mini-empanada-carne',category:'empanadas',count:10},
  {image:'mini-empanada-pollo',category:'empanadas',count:10},
];

export function localCatalogPreview(): boolean {
  if (!process.env.LOCAL_CATALOG_URL || !process.env.SITE_URL) return false;
  try { return ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(process.env.SITE_URL).hostname); }
  catch { return false; }
}

export function previewProductImage(id: string): string | undefined {
  const item = previewPresentation(id);
  return item ? `/images/products/scenes/${item.image}.jpeg` : undefined;
}

export function previewProductSecondaryImage(id: string): string | undefined {
  const item = previewPresentation(id);
  return item && !item.image.startsWith('mini-') ? `/images/products/${item.image}.png` : undefined;
}

function previewPresentation(id: string) {
  if (!localCatalogPreview() || !/^00000000-0000-4000-8000-\d{12}$/.test(id)) return undefined;
  return previewPresentations[(Number(id.slice(-12)) - 1) % previewPresentations.length];
}

export function previewProductDetails(id: string, locale: Locale) {
  const item = previewPresentation(id);
  return item ? {category:item.category==='arepas'?'Arepas':'Empanadas',presentation:`${item.count} ${locale==='es'?'unidades':'pieces'}`} : undefined;
}
