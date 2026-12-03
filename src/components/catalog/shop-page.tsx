import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { PageHero } from '@/components/site/page-hero';
import { ProductCard } from './product-card';
import { products, categories } from '@/lib/catalog';
import { messages, type Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';

export type Search = Record<string, string | string[] | undefined>;
export async function ShopPage({ locale, search }: { locale: Locale; search: Search }) {
  const t = copy[locale]; const c = messages[locale];
  const q = typeof search.q === 'string' ? search.q.trim().normalize('NFC') : '';
  if ((search.q !== undefined && typeof search.q !== 'string') || q.length > 80 || /[\u0000-\u001f\u007f]/.test(q)) notFound();
  const rawPage = search.page ?? '1';
  if (typeof rawPage !== 'string' || !/^[1-9][0-9]*$/.test(rawPage) || Number(rawPage) > 10000) notFound();
  const category = search.category;
  if (category !== undefined && (typeof category !== 'string' || category.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(category))) notFound();
  const page = Number(rawPage);
  const [result, groups] = await Promise.all([products(locale, page, q, category), categories(locale)]);
  const link = (n: number, selected: string | undefined) => `${href(locale, 'shop')}?${new URLSearchParams({ ...(q ? { q } : {}), ...(selected ? { category: selected } : {}), page: String(n) })}`;
  return <>
    <PageHero eyebrow={t.shop} title={t.shopTitle} text={t.shopText} />
    <section className="site-container section-pad" aria-label={c.catalog}>
      <form method="get" action={href(locale, 'shop')} className="search-form">
        <div><label htmlFor="q">{c.search}</label><input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder={c.searchHint} /></div>
        {category && <input type="hidden" name="category" value={category} />}
        <Button type="submit">{c.submit}</Button>
        {(q || category) && <Link href={href(locale, 'shop')} className={buttonVariants({ variant: 'outline' })}>{t.clearFilters}</Link>}
      </form>
      {groups.length > 0 && <nav className="category-pills" aria-label={t.category}>
        <Link href={link(1, undefined)} aria-current={!category ? 'page' : undefined}>{t.all}</Link>
        {groups.map(group => <Link key={group.id} href={link(1, group.slug)} aria-current={category === group.slug ? 'page' : undefined}>{group.name}</Link>)}
      </nav>}
      <div className="results-heading"><h2>{c.catalog}</h2><span>{result.meta.pagination.total} {c.products}</span></div>
      {result.data.length === 0 ? <div className="empty-state"><span className="empty-mark" aria-hidden="true">○</span><h3>{q || category ? c.noResults : c.empty}</h3><p>{t.shopText}</p></div> :
        <div className="product-grid">{result.data.map(item => <ProductCard key={item.id} item={item} locale={locale} />)}</div>}
      {result.meta.pagination.pageCount > 1 && <nav aria-label={c.page} className="pagination">
        {page > 1 && <Link href={link(page - 1, category)} className={buttonVariants({ variant: 'outline' })}>{c.previous}</Link>}
        <span>{c.page} {page} {c.of} {result.meta.pagination.pageCount}</span>
        {page < result.meta.pagination.pageCount && <Link href={link(page + 1, category)} className={buttonVariants({ variant: 'outline' })}>{c.next}</Link>}
      </nav>}
    </section>
  </>;
}
