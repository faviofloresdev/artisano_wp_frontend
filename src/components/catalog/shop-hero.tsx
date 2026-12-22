import Image from 'next/image';
import { copy } from '@/lib/site-copy';
import type { Locale } from '@/lib/i18n';
import { contentSlot, contentText } from '@/lib/web-content-shared';
import { webContent } from '@/lib/web-content';
import { SectionDivider } from '@/components/site/section-divider';
import styles from './shop-hero.module.css';

export async function ShopHero({locale}:{locale:Locale}) {
 const t=copy[locale],content=contentSlot(await webContent(locale),'shop-hero');
 const image=content?.imageUrl||'/images/products/scenes/mini-empanada-pollo.jpeg';
 return <section className={`${styles.hero} interior-hero`}>
  {image&&<Image src={image} alt={content?.imageAlt||''} fill priority sizes="100vw" unoptimized={image.startsWith('https://')} className={styles.image}/>}
  <div className={styles.shade}/>
  <div className={`site-container ${styles.copy} interior-hero-content`}><p className={styles.eyebrow} data-hero-eyebrow>{t.shop}</p><h1>{contentText(content,'title',t.shopTitle)}</h1><p data-hero-description>{contentText(content,'text',t.shopText)}</p></div>
  <SectionDivider from="transparent" to="paper"/>
 </section>;
}
