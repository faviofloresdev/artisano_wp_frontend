export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];
export function isLocale(value: string): value is Locale { return value === 'es' || value === 'en'; }
export const messages = {
  es: {
    noAvailable: 'Por ahora no hay productos disponibles.',
    catalog: 'Nuestros productos', intro: 'Conoce nuestras presentaciones y encuentra tu próxima elección.',
    search: 'Buscar productos', searchHint: 'Nombre o descripción', submit: 'Buscar', clear: 'Limpiar búsqueda',
    empty: 'Todavía no hay productos publicados.', noResults: 'No encontramos productos con esa búsqueda.',
    unavailable: 'El catálogo no está disponible en este momento. Inténtalo nuevamente en unos minutos.',
    detail: 'Ver producto', back: 'Volver al catálogo', previous: 'Anterior', next: 'Siguiente',
    page: 'Página', of: 'de', products: 'productos', florida: 'Entregas inicialmente en Florida',
    preparation: 'Estamos preparando la información de esta presentación.',
    notFound: 'No encontramos esta página.', home: 'Ir al catálogo', language: 'Cambiar idioma',
  },
  en: {
    noAvailable: 'No products are currently available.',
    catalog: 'Our products', intro: 'Explore our product sizes and find your next choice.',
    search: 'Search products', searchHint: 'Name or description', submit: 'Search', clear: 'Clear search',
    empty: 'No products have been published yet.', noResults: 'No products match your search.',
    unavailable: 'The catalog is currently unavailable. Please try again in a few minutes.',
    detail: 'View product', back: 'Back to catalog', previous: 'Previous', next: 'Next',
    page: 'Page', of: 'of', products: 'products', florida: 'Initial deliveries within Florida',
    preparation: 'We are preparing the information for this product size.',
    notFound: 'We could not find this page.', home: 'Go to catalog', language: 'Change language',
  },
} as const;
