import Link from 'next/link';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';
import { contentText, type ContentSection } from '@/lib/web-content-shared';
import styles from './home-story.module.css';
import { CardReveal } from './card-reveal';
import { StoryScrollLines } from './story-scroll-lines';

export function HomeStory({ locale, content }: { locale: Locale; content?: ContentSection }) {
  const t = copy[locale];
  return <section data-reveal-children className={`story-strip ${styles.section}`} aria-labelledby="home-story-title">
    <StoryScrollLines />
    <div data-story-reveal className={`site-container ${styles.layout}`}>
      <div>
        <p className={styles.eyebrow}>{locale === 'es' ? 'Sobre ARTISANO' : 'About ARTISANO'}</p>
        <h2 id="home-story-title" className={styles.title}>{contentText(content, 'title', t.aboutTitle)}</h2>
      </div>
      <div className={styles.copy}>
        <p>{contentText(content, 'text', t.aboutText)}</p>
        <Link href={content?.primaryHref || href(locale, 'about')} className={`brand-cta ${styles.action}`}>
          {contentText(content, 'primaryLabel', t.aboutLink)}<span aria-hidden="true">→</span>
        </Link>
      </div>
      <CardReveal selector=":scope > div" />
    </div>
  </section>;
}
