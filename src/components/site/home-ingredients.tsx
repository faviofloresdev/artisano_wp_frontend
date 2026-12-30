import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { href } from '@/lib/routes';
import styles from './home-ingredients.module.css';
import photoStyles from './ingredient-photos.module.css';
import { contentText, type ContentSection } from '@/lib/web-content-shared';
import { FoodDoodle } from './food-doodle';

const messages = {
  es: { eyebrow: 'Nuestros ingredientes', title: 'Cada receta, a la vista.', text: 'Maíz, quesos y rellenos con su propia combinación. Descubre qué lleva cada una de nuestras siete presentaciones.', points: ['Maíz en nuestras arepas y empanadas', 'Rellenos de queso, carne y pollo', 'Ingredientes y alérgenos por producto'], action: 'Conoce los ingredientes', arepa: 'Arepas tradicionales servidas junto a su empaque', empanada: 'Empanadas de pollo servidas junto a su empaque' },
  en: { eyebrow: 'Our ingredients', title: 'Every recipe, a closer look.', text: 'Corn, cheeses and fillings with their own combinations. Discover what goes into each of our seven products.', points: ['Corn in our arepas and empanadas', 'Cheese, beef and chicken fillings', 'Ingredients and allergens by product'], action: 'Explore our ingredients', arepa: 'Traditional arepas served beside their package', empanada: 'Chicken empanadas served beside their package' },
} as const;

export function HomeIngredients({ locale, content }: { locale: Locale; content?: ContentSection }) {
  const t = messages[locale];
  const first=content?.imageUrl||'/images/products/scenes/arepa-tradicional.jpeg',second=content?.secondImageUrl||'/images/products/scenes/empanada-pollo.jpeg';
  return <section id="ingredients" className={`ingredients-section ${styles.section}`} aria-labelledby="home-ingredients-title">
    <FoodDoodle kind="kitchen" tone="paper"/>
    <div className={`site-container ${styles.layout}`}>
      <div className={styles.photos}>
        <Image className={photoStyles.photo} src={first} alt={content?.imageAlt||t.arepa} unoptimized={first.startsWith('https://')} width={450} height={600} sizes="(max-width: 760px) 44vw, 29vw" />
        <Image className={photoStyles.photo} src={second} alt={content?.secondImageAlt||t.empanada} unoptimized={second.startsWith('https://')} width={450} height={600} sizes="(max-width: 760px) 44vw, 29vw" />
      </div>
      <div className={styles.copy}>
        <p className={styles.eyebrow}><span aria-hidden="true">✦</span> {contentText(content,'eyebrow',t.eyebrow)}</p>
        <h2 id="home-ingredients-title">{contentText(content,'title',t.title)}</h2><p className={styles.description}>{contentText(content,'text',t.text)}</p>
        <ul>{(content?.items?content.items.map(item=>item.text||''):t.points).map((point,index) => <li key={index}><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m4 10 4 4 8-9" /></svg>{point}</li>)}</ul>
        <Link href={content?.primaryHref||href(locale, 'ingredients')} className={`brand-cta ${styles.action}`}>{contentText(content,'primaryLabel',t.action)}<span aria-hidden="true">→</span></Link>
      </div>
    </div>
  </section>;
}
