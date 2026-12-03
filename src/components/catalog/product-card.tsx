import Link from 'next/link';
import type { CatalogEntry } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';

export function ProductCard({ item, locale }: { item: CatalogEntry; locale: Locale }) {
  const t = copy[locale];
  return <article className="product-card">
    <div className="product-image-placeholder" aria-label={t.noImage}>
      <svg viewBox="0 0 80 80" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="15" y="12" width="50" height="56" rx="8" /><circle cx="40" cy="39" r="16" /><path d="M27 39h26M40 26v26" /></svg>
      <span>{t.noImage}</span>
    </div>
    <div className="product-card-body"><h3><Link href={href(locale, 'shop', item.slug)}>{item.name}</Link></h3>
      {item.summary && <p>{item.summary}</p>}
      <Link href={href(locale, 'shop', item.slug)} className="text-link">{locale === 'es' ? 'Ver producto' : 'View product'} <span aria-hidden="true">↗</span><span className="sr-only">: {item.name}</span></Link>
    </div>
  </article>;
}
