import Image from 'next/image';
import {ServiceState} from './service-state';
import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { href } from '@/lib/routes';
import { ingredientHighlights, ingredientPageCopy } from '@/lib/ingredients';
import { products as catalogProducts } from '@/lib/catalog';
import { buttonVariants } from '@/components/ui/button';
import { SectionDivider } from './section-divider';
import {IngredientCardReveal} from './ingredient-card-reveal';
import styles from './ingredients-page.module.css';
import photoStyles from './ingredient-photos.module.css';
import {FoodDoodle} from './food-doodle';
import doodles from './food-doodle.module.css';
import { contentSlot, contentText, type ContentSection, type WebContent } from '@/lib/web-content-shared';

export function IngredientPhotos({ locale, content }: { locale: Locale; content?: ContentSection }) {
  const first=content?.imageUrl||'/images/products/scenes/arepa-tradicional.jpeg',second=content?.secondImageUrl||'/images/products/scenes/empanada-carne.jpeg';
  return <div className={`${styles.photos} interior-hero-visual`}>
    <Image className={photoStyles.photo} src={first} alt={content?.imageAlt||(locale === 'es' ? 'Arepas tradicionales servidas junto a su empaque' : 'Traditional arepas served beside their package')} unoptimized={first.startsWith('https://')} width={300} height={375} sizes="(max-width: 760px) 43vw, 23vw" />
    <Image className={photoStyles.photo} src={second} alt={content?.secondImageAlt||(locale === 'es' ? 'Empanadas de carne servidas junto a su empaque' : 'Beef empanadas served beside their package')} unoptimized={second.startsWith('https://')} width={300} height={375} sizes="(max-width: 760px) 43vw, 23vw" />
  </div>;
}

export async function IngredientsPage({ locale, cms }: { locale: Locale; cms?: WebContent }) {
  const t = ingredientPageCopy[locale];
  const intro=contentSlot(cms,'ingredients-intro'),overview=contentSlot(cms,'ingredients-main'),recipes=contentSlot(cms,'ingredients-recipes');
  const catalog=recipes===undefined?await catalogProducts(locale,1,'').catch(()=>null):null;
  const products = recipes?.items?recipes.items.map((item,index)=>({slug:String(index),title:item.title||'',ingredients:item.text||'',allergen:item.subtitle||'',image:item.imageUrl||''})):(catalog?.data||[]).filter(item=>item.details?.ingredients).map(item=>({slug:item.slug,title:item.name,ingredients:item.details!.ingredients!,allergen:item.details?.allergens||'',image:item.media?.primary||''}));
  const highlights=overview?.items?overview.items.map((item,index)=>({id:String(index),name:item.title||'',subtitle:item.subtitle||'',text:item.text||''})):ingredientHighlights.map(item=>({id:item.id,name:item[locale][0],subtitle:item[locale][1],text:item[locale][2]}));
  return <div data-ingredients-page>
    {intro!==null&&<section className={`${styles.hero} interior-hero`} data-ingredient-hero>
      <div className={`site-container ${styles.heroGrid} interior-hero-content`}>
        <div><p className={styles.eyebrow} data-hero-eyebrow>{contentText(intro,'eyebrow',t.ingredients)}</p><h1>{contentText(intro,'title',t.title)}</h1><p className={styles.intro} data-hero-description>{contentText(intro,'text',t.intro)}</p><Link href={intro?.primaryHref||'#product-ingredients'} className={`${buttonVariants()} ${styles.heroAction}`}>{contentText(intro,'primaryLabel',t.all)}<span aria-hidden="true">↓</span></Link></div>
        <IngredientPhotos locale={locale} content={intro} />
      </div>
    </section>}
    {overview!==null&&<>{intro!==null&&<SectionDivider from="orange" to="wine"/>}<section id="ingredient-overview" className={styles.overview} aria-labelledby="ingredient-overview-title"><div className="site-container">
      <div className={`${styles.heading} ${doodles.heading}`}><FoodDoodle kind="kitchen" tone="paper"/><h2 id="ingredient-overview-title">{contentText(overview,'title',t.heading)}</h2><p>{contentText(overview,'text',t.overview)}</p></div>
      <div className={styles.ingredientGrid}>{highlights.map(ingredient => {
        const {name,subtitle,text}=ingredient;
        return <section id={`ingredient-${ingredient.id}`} key={ingredient.id} className={styles.ingredient} aria-labelledby={`ingredient-${ingredient.id}-title`}>
          <h3 id={`ingredient-${ingredient.id}-title`}>{name}</h3><p className={styles.subtitle}>{subtitle}</p><p>{text}</p>
        </section>;
      })}<IngredientCardReveal key={locale+highlights.map(item=>item.id).join(',')}/></div>
    </div></section></>}
    {recipes!==null&&<><SectionDivider from={overview!==null?'wine':intro!==null?'orange':'paper'} to="paper" />
    <section id="product-ingredients" className={styles.recipes} aria-labelledby="product-ingredients-title">
      <div className="site-container">
        <div className={styles.heading}><h2 id="product-ingredients-title">{contentText(recipes,'title',t.recipes)}</h2><p>{contentText(recipes,'text',t.recipesIntro)}</p></div>
        {recipes===undefined&&catalog===null&&<ServiceState locale={locale} compact/>}
        <div className={styles.recipeList}>{products.map(product => <details key={product.slug} id={`recipe-${product.slug}`} className={styles.recipe}>
          <summary>{product.image&&<Image src={product.image} alt="" unoptimized={product.image.startsWith('https://')} width={64} height={80} sizes="64px" />}<span className={styles.recipeTitle}>{product.title}<span className={styles.allergen}>{product.allergen}</span></span><span className={styles.expand} aria-hidden="true">+</span></summary>
          <div className={styles.recipeBody}><h3>{t.ingredients}</h3><p lang={locale}>{product.ingredients}</p><h3>{t.allergens}</h3><p>{product.allergen}.</p></div>
        </details>)}</div>
        <Link href={href(locale, 'shop')} className={`${buttonVariants()} ${styles.shopAction}`}>{t.action}<span aria-hidden="true">→</span></Link>
      </div>
    </section><SectionDivider from="paper" to="beige"/></>}
    {recipes===null&&(overview!==null||intro!==null)&&<SectionDivider from={overview!==null?'wine':'orange'} to="beige"/>}
  </div>;
}
