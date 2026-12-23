import type { Locale } from './i18n';
export const sections = {
  shop: { es: 'tienda', en: 'shop' }, stores: { es: 'compra-local', en: 'where-to-buy' },
  about: { es: 'nosotros', en: 'about' }, ingredients: { es: 'ingredientes', en: 'ingredients' },
  contact: { es: 'contacto', en: 'contact' }, faq: { es: 'preguntas-frecuentes', en: 'faq' },
  catering: { es: 'catering', en: 'catering' },
  shipping: { es: 'envios-y-devoluciones', en: 'shipping-and-returns' },
  privacy: { es: 'privacidad', en: 'privacy' }, terms: { es: 'terminos-y-condiciones', en: 'terms' },
  cart: { es: 'carrito', en: 'cart' }, checkout: { es: 'checkout', en: 'checkout' },
  confirmation: { es: 'pedido', en: 'order' },
} as const;
export type Section = keyof typeof sections;
export function href(locale: Locale, section?: Section, slug?: string) {
  if(section==='shipping')return `/${locale}/${sections.faq[locale]}#shipping`;
  return `/${locale}${section ? `/${sections[section][locale]}` : ''}${slug ? `/${encodeURIComponent(slug)}` : ''}`;
}
export function sectionFor(locale: Locale, segment: string): Section | undefined {
  return (Object.keys(sections) as Section[]).find(key => sections[key][locale] === segment);
}
export function translatedPath(locale: Locale, pathname: string): string {
  const [, previous, segment, slug] = pathname.split('/');
  if (previous !== 'es' && previous !== 'en') return href(locale);
  if (!segment) return href(locale);
  const section = sectionFor(previous, segment);
  // Product translations can have different slugs. Return to the translated shop.
  return section ? href(locale, section) : href(locale);
}
