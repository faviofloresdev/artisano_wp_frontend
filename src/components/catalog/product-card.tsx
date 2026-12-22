import Link from 'next/link';
import { ProductImage } from './product-image';
import type { CatalogEntry } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';

export function ProductCard({ item, locale, previewImage, secondaryImage, details, showPresentation = true }: { item: CatalogEntry; locale: Locale; previewImage?: string; secondaryImage?: string; details?: { category: string; presentation: string }; showPresentation?: boolean }) {
  const t = copy[locale];
  const image=item.media?.primary||previewImage,alternate=item.media?.secondary||secondaryImage;
  const presentation=item.presentation?{category:item.presentation.category||'',presentation:item.presentation.units?`${item.presentation.units} ${locale==='es'?'unidades':'pieces'}`:''}:details;
  return <article className="product-card">
    {image ? <ProductImage src={image} secondarySrc={alternate} name={item.media?.alt||item.name} /> : <div className="product-image-placeholder" aria-label={t.noImage}>
      <svg viewBox="0 0 80 80" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="15" y="12" width="50" height="56" rx="8" /><circle cx="40" cy="39" r="16" /><path d="M27 39h26M40 26v26" /></svg>
      <span>{t.noImage}</span>
    </div>}
    <div className="product-card-body">
      {presentation && <div className="product-card-meta"><span>{presentation.category}</span>{showPresentation && presentation.presentation && <span>{presentation.presentation}</span>}</div>}
      <h3><Link href={href(locale, 'shop', item.slug)}>{item.name}</Link></h3>
      {item.summary && <p>{item.summary}</p>}
      <Link href={href(locale, 'shop', item.slug)} className="brand-cta product-card-action">{locale === 'es' ? 'Ver producto' : 'View product'} <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg><span className="sr-only">: {item.name}</span></Link>
    </div>
  </article>;
}
