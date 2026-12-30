import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/lib/i18n';
import { href } from '@/lib/routes';
import { contentSlot, type WebContent } from '@/lib/web-content-shared';
import { directChannel } from '@/lib/contact-channels';
import { instagramPostUrl } from '@/lib/instagram-post';
import { PartyTrayBuilder } from './party-tray-builder';
import { InstagramPosts } from './instagram-posts';
import { CardReveal } from './card-reveal';
import { PageHero } from './page-hero';
import { BrandLogo } from './brand-logo';
import styles from './catering-page.module.css';

export function CateringPage({ locale, cms }: { locale: Locale; cms?: WebContent }) {
 const es = locale === 'es', hero = contentSlot(cms, 'catering'), trays = contentSlot(cms, 'catering-trays'), sizes = contentSlot(cms, 'catering-sizes'), story = contentSlot(cms, 'catering-story');
 if (!hero) return <div data-catering-page><PageHero title="Catering"/>{hero === undefined && <section className="site-container section-pad"><p>{es ? '¿Planeas una celebración? Escríbenos para consultar nuestras bandejas.' : 'Planning a celebration? Contact us to ask about our party trays.'}</p><Link href={href(locale, 'contact')} className="brand-cta">{es ? 'Contáctanos' : 'Contact us'}</Link></section>}</div>;
 const instagram = contentSlot(cms, 'social')?.items?.find(item => item.title?.toLowerCase() === 'instagram')?.url;
 const whatsapp = contentSlot(cms, 'contact')?.items?.map(directChannel).find(channel => channel?.kind === 'whatsapp')?.href;
 const reel = instagramPostUrl(story?.primaryHref || '');
 return <div className={styles.page} data-catering-page>
  <section className={styles.hero} aria-labelledby="catering-title">
   <div className={`site-container ${styles.heroGrid}`}><CardReveal selector=":scope > .catering-hero-copy, :scope > .catering-hero-photo"/>
    <div className={`catering-hero-copy ${styles.heroCopy}`}><p className={styles.eyebrow}>{hero.eyebrow}</p><h1 id="catering-title">{hero.title}</h1><p className={styles.intro}>{hero.text}</p><div className={styles.heroActions}>{trays && hero.primaryHref && <Link href={hero.primaryHref} className="brand-cta">{hero.primaryLabel}<Arrow/></Link>}{hero.secondaryHref && <a href={hero.secondaryHref} target="_blank" rel="noopener noreferrer" className={styles.lightLink}>{hero.secondaryLabel}<Arrow/></a>}</div><div className={styles.heroNote}><span aria-hidden="true">✦</span><span>{es ? 'Bandejas para compartir, a tu gusto.' : 'Party trays, made your way.'}</span></div></div>
    {hero.imageUrl && <div className={`catering-hero-photo ${styles.heroPhoto}`}><Image src={hero.imageUrl} alt={hero.imageAlt || ''} fill sizes="(max-width: 760px) 100vw, 50vw" priority unoptimized={hero.imageUrl.startsWith('https://')}/><span className={styles.photoStamp} data-catering-logo><BrandLogo src={contentSlot(cms,'header')?.imageUrl || undefined} alt={contentSlot(cms,'header')?.imageAlt || undefined}/></span></div>}
   </div>
  </section>
  {trays && <section id="bandejas" className={`site-container ${styles.trays}`} aria-labelledby="catering-trays-title"><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>{trays.eyebrow}</p><h2 id="catering-trays-title">{trays.title}</h2></div><p>{trays.text}</p></div><PartyTrayBuilder locale={locale} trays={trays} sizes={sizes || undefined} whatsapp={story?.secondaryHref || whatsapp} whatsappLabel={story?.secondaryLabel} instagram={instagram}/></section>}
  {story && <section className={styles.story} aria-labelledby="catering-story-title"><div className={`site-container ${styles.storyGrid}`}><CardReveal selector=":scope > .catering-story-copy, :scope > .catering-story-reel"/><div className={`catering-story-copy ${styles.storyCopy}`}><p className={styles.eyebrow}>{story.eyebrow}</p><h2 id="catering-story-title">{story.title}</h2><p>{story.text}</p>{reel && <a className="brand-cta" href={reel} target="_blank" rel="noopener noreferrer">{story.primaryLabel || (es ? 'Ver en Instagram' : 'View on Instagram')}<Arrow/></a>}</div>{reel && <div className={`catering-story-reel ${styles.reel}`}><InstagramPosts locale={locale} posts={[{ url: reel, title: 'ARTISANO Party Trays' }]}/></div>}</div></section>}
 </div>;
}

function Arrow() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>; }
