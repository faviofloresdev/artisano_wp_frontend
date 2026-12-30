import Link from 'next/link';
import { products, categories } from '@/lib/catalog';
import { messages, type Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { buttonVariants } from '@/components/ui/button';
import { ProductCard } from '@/components/catalog/product-card';
import { HeroCarousel } from './hero-carousel';
import { SectionDivider } from './section-divider';
import { previewProductImage, previewProductDetails, previewProductSecondaryImage } from '@/lib/local-preview';
import { SectionReveal } from './section-reveal';
import { CardReveal } from './card-reveal';
import { HomeIngredients } from './home-ingredients';
import { HomeSocial } from './home-social';
import { HomeStory } from './home-story';
import { Fragment } from 'react';
import { webContent } from '@/lib/web-content';
import { contentSlot, contentText } from '@/lib/web-content-shared';
import { FoodDoodle } from './food-doodle';
import {ServiceState} from './service-state';
import doodles from './food-doodle.module.css';

export async function HomePage({ locale, category }: { locale: Locale; category?: string }) {
  const t = copy[locale];
  const cms=await webContent(locale),productContent=contentSlot(cms,'home-products'),ingredientsContent=contentSlot(cms,'home-ingredients'),story=contentSlot(cms,'home-story'),stores=contentSlot(cms,'home-stores');
  let previousTone:'paper'|'wine'|'teal'='paper';
  const sections:{key:string;tone:'paper'|'wine'|'teal';node:React.ReactNode}[]=[];
  if(ingredientsContent!==null)sections.push({key:'ingredients',tone:'wine',node:<HomeIngredients locale={locale} content={ingredientsContent}/>});
  if(story!==null)sections.push({key:'story',tone:'teal',node:<HomeStory locale={locale} content={story}/>});
  if(stores!==null)sections.push({key:'stores',tone:'paper',node:<section className="retail-section section-pad"><div className="site-container"><div className="local-banner"><div className={doodles.copyGroup}><FoodDoodle kind="pair" tone="paper"/><h2>{contentText(stores,'title',t.localTitle)}</h2><p>{contentText(stores,'text',t.localText)}</p></div><Link href={stores?.primaryHref||href(locale,'stores')} className={buttonVariants()}>{contentText(stores,'primaryLabel',t.heroStores)}</Link></div></div></section>});
  const editorial=sections.map(section=>{const from=previousTone;previousTone=section.tone;return <Fragment key={section.key}><SectionDivider from={from} to={section.tone}/>{section.node}</Fragment>;});
  const [catalog, groups] = await Promise.all([products(locale, 1, '', category,undefined,undefined,true).catch(() => null), categories(locale).catch(() => [])]);
  return <>
    <SectionReveal />
    <HeroCarousel locale={locale} cms={cms} />
    {productContent!==null && <section id="products" data-reveal-children className="featured-section section-pad" aria-labelledby="home-products-title"><div className="site-container">
      <div className="section-heading section-heading--row"><div><h2 id="home-products-title">{contentText(productContent,'title',t.families)}</h2><p>{contentText(productContent,'text',t.familiesText)}</p></div><Link href={href(locale, 'shop')} className="text-link">{contentText(productContent,'primaryLabel',t.allProducts)}</Link></div>
      <nav className="category-pills home-category-pills" aria-label={t.category}>
        <Link href={`${href(locale)}#products`} scroll={false} aria-current={!category ? 'true' : undefined}>{t.all}</Link>
        {groups.map(group => <Link key={group.id} href={`${href(locale)}?category=${encodeURIComponent(group.slug)}#products`} scroll={false} aria-current={category === group.slug ? 'true' : undefined}>{group.name}</Link>)}
      </nav>
      {catalog && catalog.data.length > 0 ? <div className="product-grid home-product-grid">{catalog.data.slice(0, 7).map(item => <ProductCard key={item.id} item={item} locale={locale} previewImage={previewProductImage(item.id)} secondaryImage={previewProductSecondaryImage(item.id)} details={previewProductDetails(item.id, locale)} showPresentation={false} />)}<CardReveal key={category||'all'}/></div> : catalog?<div className="catalog-notice"><p>{messages[locale].noAvailable}</p><Link href={`${href(locale)}#products`} scroll={false} className="text-link">{t.clearFilters}</Link></div>:<ServiceState locale={locale} compact/>}
    </div></section>}
    {editorial}
    <HomeSocial locale={locale} cms={cms} fromTone={previousTone} />
  </>;
}
