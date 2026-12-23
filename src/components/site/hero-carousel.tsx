'use client';

import Image from 'next/image';
import {HeroVideo} from './hero-video';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { buttonVariants } from '@/components/ui/button';
import { SectionDivider } from './section-divider';
import { contentSlot, contentText, type WebContent } from '@/lib/web-content-shared';

const defaultSlides = [
  { src: '/images/home/hero/wide/arepa-queso-hero.webp', es: 'Arepas de queso servidas con su empaque ARTISANO sobre fondo turquesa', en: 'Cheese arepas served alongside their ARTISANO packaging on a turquoise background' },
  { src: '/images/home/hero/wide/empanada-pollo-hero.webp', es: 'Empanadas de pollo servidas con su empaque ARTISANO sobre fondo naranja', en: 'Chicken empanadas served alongside their ARTISANO packaging on an orange background' },
  { src: '/images/home/hero/wide/arepa-tradicional-hero.webp', es: 'Arepas tradicionales servidas con su empaque ARTISANO en un ambiente cálido', en: 'Traditional arepas served alongside their ARTISANO packaging in a warm setting' },
];

export function HeroCarousel({ locale, cms }: { locale: Locale; cms?: WebContent }) {
  const [selection, setSelection] = useState({ index: 0, direction: 0 });
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const es = locale === 'es';
  const t = copy[locale];
  const banners = [
    { title: t.heroTitle, text: t.heroText, theme: 'orange', primary: t.heroShop, primaryHref: href(locale, 'shop'), secondary: t.heroStores, secondaryHref: href(locale, 'stores') },
    { title: t.shopTitle, text: t.shopText, theme: 'teal', primary: t.allProducts, primaryHref: href(locale, 'shop'), secondary: t.heroStores, secondaryHref: href(locale, 'stores') },
    { title: t.aboutHero, text: t.aboutIntro, theme: 'beige', primary: t.aboutLink, primaryHref: href(locale, 'about'), secondary: t.heroShop, secondaryHref: href(locale, 'shop') },
  ].flatMap((item,position)=>{
    const section=contentSlot(cms,`home-hero-${position+1}`);if(section===null)return [];
    return [{...item,title:contentText(section,'title',item.title),text:contentText(section,'text',item.text),primary:contentText(section,'primaryLabel',item.primary),primaryHref:contentText(section,'primaryHref',item.primaryHref),secondary:contentText(section,'secondaryLabel',item.secondary),secondaryHref:contentText(section,'secondaryHref',item.secondaryHref),video:position===0,src:position===0?'/images/home/hero/video/artisano-productos-poster.webp':section?.imageUrl||defaultSlides[position].src,alt:position===0?(es?'Presentaciones de arepas y empanadas ARTISANO sobre fondo naranja': 'ARTISANO arepa and empanada packages on an orange background'):section?.imageAlt||defaultSlides[position][locale]}];
  });
  const slides=banners.map(item=>({src:item.src,[locale]:item.alt}));
  const {direction}=selection,index=selection.index%Math.max(1,slides.length);
  const slideCount = slides.length;
  useEffect(() => {
    const updateVisibility = () => setHidden(document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);
  useEffect(() => {
    if (focused || hidden || slideCount < 2) return;
    const timer = window.setTimeout(() => setSelection(current => ({ index: (current.index + 1) % slideCount, direction: 1 })), 15_000);
    return () => window.clearTimeout(timer);
  }, [focused, hidden, slideCount, selection]);
  const move=(step:number)=>setSelection(current=>({index:(current.index+step+slides.length)%slides.length,direction:step}));
  const select=(position:number)=>setSelection(current=>position===current.index?current:({index:position,direction:position===(current.index+1)%slides.length?1:-1}));
  if(!banners.length)return null;
  const banner = banners[index];
  return <><section className={`home-hero hero-carousel home-hero--${banner.theme}`} role="region" aria-roledescription={es ? 'carrusel' : 'carousel'} aria-label={es ? 'Destacados de ARTISANO' : 'ARTISANO highlights'} tabIndex={0} onFocusCapture={event => setFocused(event.target.matches(':focus-visible'))} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }} onKeyDown={event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); }
  }}>
    <div id="hero-slide" className="hero-carousel-track">
      {banners.map((item, position) => {
        const active = position === index;
        const offset = active ? 0 : position === (index + 1) % slides.length ? 1 : -1;
        const Heading = active ? 'h1' : 'div';
        // The far panel resets offscreen; only the outgoing and incoming panels animate.
        return <div key={item.theme} className={`hero-carousel-panel keep-motion hero-carousel-panel--${item.theme}${offset === direction ? ' hero-carousel-panel--reset' : ''}`} style={{ transform: `translateX(${offset * 100}%)` }} role="group" aria-roledescription={es ? 'diapositiva' : 'slide'} aria-label={`${position + 1} ${es ? 'de' : 'of'} ${slides.length}`} aria-hidden={!active} inert={!active}>
          <div className="hero-art"><div className="hero-carousel-stage">{item.video?<HeroVideo active={active} paused={focused||hidden} src="/images/home/hero/video/artisano-productos-hero-hd.mp4" poster={item.src} alt={item.alt}/>:<Image src={slides[position].src} alt={slides[position][locale]} unoptimized={slides[position].src.startsWith('https://')} fill sizes="100vw" priority={position === 0} loading={position === 0 ? undefined : 'eager'} />}</div></div>
          <div className="site-container home-hero-grid">
            <div className="home-hero-copy"><Heading className="hero-title-sizer">{item.title}</Heading><p className="hero-description">{item.text}</p>
              <div className="hero-actions"><Link href={item.primaryHref} className={`${buttonVariants()} hero-primary-cta`}>{item.primary}</Link><Link href={item.secondaryHref} className="brand-cta hero-secondary-cta">{item.secondary}</Link></div>
            </div>
          </div>
        </div>;
      })}
    </div>
    <button type="button" className="hero-carousel-arrow hero-carousel-arrow--previous" aria-controls="hero-slide" aria-label={es ? 'Banner anterior' : 'Previous banner'} onClick={() => move(-1)}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
    </button>
    <button type="button" className="hero-carousel-arrow hero-carousel-arrow--next" aria-controls="hero-slide" aria-label={es ? 'Banner siguiente' : 'Next banner'} onClick={() => move(1)}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
    </button>
    <div className="hero-carousel-controls"><div className="hero-carousel-indicators" aria-label={es ? 'Seleccionar banner' : 'Select banner'}>
      {slides.map((item, position) => <button key={item.src} type="button" aria-label={`${es ? 'Mostrar banner' : 'Show banner'} ${position + 1}`} aria-pressed={position === index} aria-controls="hero-slide" onClick={() => select(position)}><span aria-hidden="true" /></button>)}
    </div>
    </div>
    <p className="sr-only" aria-live={!focused && !hidden ? 'off' : 'polite'} aria-atomic="true">Banner {index + 1} {es ? 'de' : 'of'} {slides.length}: {banner.title}</p>
    <SectionDivider from="transparent" to="paper" />
  </section></>;
}
