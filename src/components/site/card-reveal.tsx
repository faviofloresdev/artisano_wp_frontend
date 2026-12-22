'use client';

import { useEffect, useRef } from 'react';

/** Observe individual cards without wrapping or changing the server-rendered grid. */
export function CardReveal({ selector = ':scope > article', stagger = 180 }: { selector?: string; stagger?: number }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const grid = marker.current?.parentElement;
    if (!grid || !('IntersectionObserver' in window)) return;
    const cards = [...grid.querySelectorAll<HTMLElement>(selector)];
    const retainedMotion = new Set(cards.filter(card => card.classList.contains('keep-motion')));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          const card = entry.target as HTMLElement;
          card.dataset.cardVisible = 'false';
          card.style.setProperty('--card-delay', '0ms');
        }
      }
      entries.filter(entry => entry.intersectionRatio >= .18).sort((a, b) => cards.indexOf(a.target as HTMLElement) - cards.indexOf(b.target as HTMLElement)).forEach((entry, index) => {
        const card = entry.target as HTMLElement;
        card.style.setProperty('--card-delay', `${Math.min(index, 6) * stagger}ms`);
        card.dataset.cardVisible = 'true';
      });
    }, { threshold: [0, .18], rootMargin: '0px 0px -56px 0px' });
    for (const card of cards) { card.classList.add('keep-motion'); card.dataset.cardReveal = 'true'; observer.observe(card); }
    return () => {
      observer.disconnect();
      for (const card of cards) { if (!retainedMotion.has(card)) card.classList.remove('keep-motion'); delete card.dataset.cardReveal; delete card.dataset.cardVisible; card.style.removeProperty('--card-delay'); }
    };
  }, [selector, stagger]);
  return <span ref={marker} hidden />;
}
