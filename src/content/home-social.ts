import type { Locale } from '@/lib/i18n';

export type ApprovedReview = { id: string; author: string; quote: Record<Locale, string> };
// Only add genuine reviews and translations approved for publication by their authors.
export const approvedReviews: ApprovedReview[] = [];
export const reviewExamples: ApprovedReview[] = [
  { id: 'example-arepas', author: '1', quote: { es: 'Las arepas de queso se volvieron uno de mis antojos favoritos para compartir en casa.', en: 'The cheese arepas have become one of my favorite cravings to share at home.' } },
  { id: 'example-empanadas', author: '2', quote: { es: 'Me encantó tener empanadas para una reunión con amigos. La próxima vez quiero probar las minis.', en: 'I loved having empanadas for a get-together with friends. Next time I want to try the minis.' } },
  { id: 'example-traditional', author: '3', quote: { es: 'Las arepas tradicionales combinan con todo lo que me gusta poner en la mesa.', en: 'The traditional arepas go with everything I love to put on the table.' } },
];

export const instagramProfile = 'https://www.instagram.com/artisano.bites/';
// Official profile supplied by ARTISANO.
export const facebookProfile = 'https://www.facebook.com/people/Artisano-bites/61590382683501/';
// Official publication permalinks provided in the client workbook; rendered as Instagram embeds.
// Publication targets: client workbook PRODUCTOS J7, J8, J10 and J12.
export const instagramGallery = [
  { slug: 'arepa-tradicional', post: 'DfAtHbyRvO3', name: { es: 'Arepas tradicionales', en: 'Traditional arepas' } },
  { slug: 'empanada-carne', post: 'DdmbxI6x_Xo', name: { es: 'Empanadas de carne', en: 'Beef empanadas' } },
  { slug: 'arepa-queso', post: 'De-EhsLxTCb', name: { es: 'Arepas de queso', en: 'Cheese arepas' } },
  { slug: 'empanada-pollo', post: 'DfPe7d_RHLS', name: { es: 'Empanadas de pollo', en: 'Chicken empanadas' } },
];

export const homeSocialCopy = {
  es: { reviews: 'Reseñas', title: '¿Ya compartiste Artisano?', text: 'Cuéntanos qué arepa o empanada llegó a tu mesa y cómo la disfrutaste.', share: 'Comparte tu experiencia', follow: 'Síguenos en Instagram', socialText: 'El antojo sigue por allá: productos, ideas y momentos para compartir.', profile: 'Seguir a @artisano.bites', post: 'Ver publicación en Instagram', newTab: 'Se abre en una nueva pestaña', example: 'Reseña de ejemplo', exampleAuthor: 'Cliente de ejemplo' },
  en: { reviews: 'Reviews', title: 'Have you shared Artisano yet?', text: 'Tell us which arepa or empanada made it to your table and how you enjoyed it.', share: 'Share your experience', follow: 'Follow us on Instagram', socialText: 'The craving continues there: products, ideas, and moments to share.', profile: 'Follow @artisano.bites', post: 'View post on Instagram', newTab: 'Opens in a new tab', example: 'Sample review', exampleAuthor: 'Sample customer' },
} as const;
