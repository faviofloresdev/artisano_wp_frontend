import Link from 'next/link';
import { products, categories } from '@/lib/catalog';
import { messages, type Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { buttonVariants } from '@/components/ui/button';
import { ProductCard } from '@/components/catalog/product-card';
import { FoodArt } from './food-art';
import { SectionDivider } from './section-divider';

export async function HomePage({ locale, category }: { locale: Locale; category?: string }) {
  const t = copy[locale];
  const [catalog, groups] = await Promise.all([products(locale, 1, '', category).catch(() => null), categories(locale).catch(() => [])]);
  const familyLink = (name: string) => {
    const category = groups.find(group => group.name.toLowerCase().includes(name));
    return href(locale, 'shop') + (category ? `?category=${encodeURIComponent(category.slug)}` : '');
  };
  return <>
    <section className="home-hero"><div className="site-container home-hero-grid">
      <div className="home-hero-copy"><h1>{t.heroTitle}</h1><p className="hero-description">{t.heroText}</p>
        <div className="hero-actions"><Link href={href(locale, 'shop')} className={buttonVariants()}>{t.heroShop}</Link><Link href={href(locale, 'stores')} className="text-link">{t.heroStores}</Link></div>
      </div>
      <div className="hero-art"><FoodArt /></div>
    </div></section>
    <SectionDivider tone="orange" />
    <section className="site-container section-pad">
      <div className="section-heading"><h2>{t.families}</h2><p>{t.familiesText}</p></div>
      <div className="family-grid">
        <Link href={familyLink('arepa')} className="family-card family-card--teal"><div><h3>{t.arepas}</h3><p>{t.explore}</p></div><FoodArt kind="arepa" /></Link>
        <Link href={familyLink('empanada')} className="family-card family-card--orange"><div><h3>{t.empanadas}</h3><p>{t.explore}</p></div><FoodArt kind="empanada" /></Link>
      </div>
    </section>
    <SectionDivider tone="paper" />
    <section id="products" className="featured-section section-pad"><div className="site-container">
      <div className="section-heading section-heading--row"><div><h2>{t.featured}</h2><p>{t.featuredText}</p></div><Link href={href(locale, 'shop')} className="text-link">{t.allProducts}</Link></div>
      <nav className="category-pills home-category-pills" aria-label={t.category}>
        <Link href={`${href(locale)}#products`} aria-current={!category ? 'true' : undefined}>{t.all}</Link>
        {groups.map(group => <Link key={group.id} href={`${href(locale)}?category=${encodeURIComponent(group.slug)}#products`} aria-current={category === group.slug ? 'true' : undefined}>{group.name}</Link>)}
      </nav>
      {catalog && catalog.data.length > 0 ? <div className="product-grid home-product-grid">{catalog.data.slice(0, 4).map(item => <ProductCard key={item.id} item={item} locale={locale} />)}</div> : <div className="catalog-notice"><p>{catalog ? messages[locale].empty : messages[locale].unavailable}</p><Link href={`${href(locale)}#products`} className="text-link">{t.clearFilters}</Link></div>}
    </div></section>
    <SectionDivider tone="paper" />
    <section className="site-container section-pad editorial-grid">
      <div className="ingredient-art" aria-hidden="true"><span className="ingredient-word">{t.ingredients}</span></div>
      <div><h2>{t.ingredientsTitle}</h2><p>{t.ingredientsText}</p><Link href={href(locale, 'ingredients')} className="text-link">{t.ingredients}</Link></div>
    </section>
    <SectionDivider tone="paper" />
    <section className="story-strip"><div className="site-container editorial-grid"><div><h2>{t.aboutTitle}</h2></div><div><p>{t.aboutText}</p><Link href={href(locale, 'about')} className="text-link">{t.aboutLink}</Link></div></div></section>
    <SectionDivider tone="teal" />
    <section className="site-container section-pad"><div className="local-banner"><div><h2>{t.localTitle}</h2><p>{t.localText}</p></div><Link href={href(locale, 'stores')} className={buttonVariants()}>{t.heroStores}</Link></div></section>
  </>;
}
