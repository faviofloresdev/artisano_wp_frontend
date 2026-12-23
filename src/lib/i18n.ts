export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];
export function isLocale(value: string): value is Locale { return value === 'es' || value === 'en'; }
export const messages = {
  es: {
    noAvailable: 'Por ahora no hay productos disponibles.',
    catalog: 'Arepas y empanadas colombianas', intro: 'Explora nuestras presentaciones y mira qué trae cada paquete antes de elegir.',
    search: 'Buscar productos', searchHint: 'Nombre o descripción', submit: 'Buscar', clear: 'Limpiar búsqueda',
    empty: 'Estamos preparando el catálogo. Vuelve pronto para conocer nuestras arepas y empanadas.', noResults: 'Por aquí no apareció ese antojo. Prueba otra búsqueda o borra los filtros.',
    unavailable: 'El catálogo no está disponible en este momento. Inténtalo nuevamente en unos minutos.',
    detail: 'Ver producto', back: 'Volver al catálogo', previous: 'Anterior', next: 'Siguiente',
    page: 'Página', of: 'de', products: 'productos', florida: 'Entregas inicialmente en Florida',
    preparation: 'Estamos preparando la información de esta presentación.',
    notFound: 'No encontramos esta página.', home: 'Ir al catálogo', language: 'Cambiar idioma',
  },
  en: {
    noAvailable: 'No products are currently available.',
    catalog: 'Colombian arepas and empanadas', intro: 'Explore our products and see what comes in each pack before choosing.',
    search: 'Search products', searchHint: 'Name or description', submit: 'Search', clear: 'Clear search',
    empty: 'Our catalog is on its way. Check back for our arepas and empanadas.', noResults: 'That craving did not turn up here. Try another search or clear the filters.',
    unavailable: 'The catalog is currently unavailable. Please try again in a few minutes.',
    detail: 'View product', back: 'Back to catalog', previous: 'Previous', next: 'Next',
    page: 'Page', of: 'of', products: 'products', florida: 'Initial deliveries within Florida',
    preparation: 'We are preparing the information for this product size.',
    notFound: 'We could not find this page.', home: 'Go to catalog', language: 'Change language',
  },
} as const;
