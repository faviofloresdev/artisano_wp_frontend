import Image from 'next/image';
import {InstagramPosts} from './instagram-posts';
import type { Locale } from '@/lib/i18n';
import { approvedReviews, reviewExamples, instagramGallery, instagramProfile, homeSocialCopy } from '@/content/home-social';
import { localCatalogPreview } from '@/lib/local-preview';
import { SectionDivider } from './section-divider';
import styles from './home-social.module.css';
import { SocialIcon } from './social-icon';
import { contentSlot, contentText, type WebContent } from '@/lib/web-content-shared';

function InstagramIcon() {
  return <SocialIcon network="instagram" />;
}

export function HomeSocial({ locale, cms, fromTone='paper' }: { locale: Locale; cms?: WebContent; fromTone?:'paper'|'wine'|'teal' }) {
  const t = homeSocialCopy[locale];
  const reviewContent=contentSlot(cms,'home-reviews'),instagramContent=contentSlot(cms,'home-instagram');
  const examples = reviewContent===undefined && approvedReviews.length === 0 && localCatalogPreview();
  const reviews = reviewContent?.items?reviewContent.items.map((item,index)=>({id:String(index),author:item.author||'',quote:{es:item.text||'',en:item.text||''}})):examples ? reviewExamples : approvedReviews;
  const reviewPhotos=[
    {src:reviewContent?.imageUrl||'/images/products/scenes/mini-arepa-queso.jpeg',alt:reviewContent?.imageUrl?reviewContent.imageAlt||'':''},
    {src:reviewContent?.secondImageUrl||'/images/products/scenes/mini-empanada-carne.jpeg',alt:reviewContent?.secondImageUrl?reviewContent.secondImageAlt||'':''},
  ];
  const profile=contentSlot(cms,'social')?.items?.find(item=>item.title?.toLowerCase()==='instagram')?.url||instagramProfile;
  const posts=instagramContent?.items?instagramContent.items.map(item=>({title:item.title||'',url:item.url||''})):instagramGallery.map(item=>({title:item.name[locale],url:`https://www.instagram.com/p/${item.post}/`}));
  return <>
    {reviewContent!==null&&<><SectionDivider from={fromTone} to="orange" />
    <section id="reviews" className={styles.reviews} aria-labelledby="reviews-title">
      <div className="site-container">
        <div className={`${styles.reviewContent}${reviews.length?' '+styles.reviewStack:''}`}>
        <div><p className={styles.eyebrow}>{t.reviews}</p><h2 id="reviews-title">{contentText(reviewContent,'title',t.title)}</h2><p className={styles.reviewIntro}>{contentText(reviewContent,'text',t.text)}</p>
          <a href={reviewContent?.primaryHref||profile} target="_blank" rel="noopener noreferrer" className={`brand-cta ${styles.reviewAction}`}>{contentText(reviewContent,'primaryLabel',t.share)}<span aria-hidden="true"> ↗</span><span className="sr-only"> — {t.newTab}</span></a>
        </div>
          <div className={styles.reviewPhotos} data-review-photos>{reviewPhotos.map((photo,index)=><Image key={index} src={photo.src} alt={photo.alt} width={240} height={300} unoptimized sizes="(max-width: 760px) 40vw, 18vw" />)}</div>
        </div>
        {reviews.length > 0 && <div className={styles.reviewGrid}>{reviews.map(review => <figure key={review.id} className={styles.review} data-review-example={examples || undefined}>{examples && <p className={styles.exampleLabel}>{t.example}</p>}<blockquote><p>{review.quote[locale]}</p></blockquote><figcaption>{examples ? `${t.exampleAuthor} ${review.author}` : review.author}</figcaption></figure>)}</div>}
      </div>
    </section></>}
    {instagramContent!==null&&<><SectionDivider from={reviewContent!==null?'orange':fromTone} to="paper" />
    <section id="instagram" className={styles.instagram} aria-labelledby="instagram-title">
      <div className="site-container">
        <div className={styles.socialHeading}><div><h2 id="instagram-title">{contentText(instagramContent,'title',t.follow)}</h2><p>{contentText(instagramContent,'text',t.socialText)}</p></div>
          <a href={instagramContent?.primaryHref||profile} target="_blank" rel="noopener noreferrer" className={`brand-cta ${styles.followAction}`}><InstagramIcon /><span>{contentText(instagramContent,'primaryLabel',t.profile)}</span><span className="sr-only"> — {t.newTab}</span></a>
        </div>
        <InstagramPosts posts={posts} locale={locale}/>
      </div>
    </section></>}
  </>;
}
