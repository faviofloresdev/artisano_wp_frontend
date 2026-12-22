import { FeatureVisual } from '@/components/ui/feature-visual';
import type { CatalogEntry } from '@/lib/catalog';
import styles from './product-detail.module.css';

export function ProductFeatures({features,locale}:{features:NonNullable<CatalogEntry['features']>;locale:'es'|'en'}) {
 if(!features.length)return null;
 return <ul className={styles.features} aria-label={locale==='es'?'Características del producto':'Product characteristics'}>{features.map(feature=><li className={styles.feature} key={feature.code} data-feature={feature.code} data-certified={feature.certified}><FeatureVisual icon={feature.icon} imageUrl={feature.iconImageUrl} size={26}/><span>{feature.label}</span></li>)}</ul>;
}
