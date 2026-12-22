'use client';

import { useEffect, useRef } from 'react';

/** Animate inner content while observing stable section bounds; keep no-JS content visible. */
export function SectionReveal({once=false}:{once?:boolean}={}) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current?.parentElement;
    if (!root || !('IntersectionObserver' in window)) return;
    const sections = [...root.querySelectorAll<HTMLElement>(':scope > section > .site-container')].filter(content => !content.parentElement?.hasAttribute('data-reveal-children'));
    const targets = new Map(sections.map(content => [content.parentElement!, content]));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const content = targets.get(entry.target as HTMLElement);
        if (content) {
          content.dataset.revealed = String(entry.isIntersecting);
          if(once&&entry.isIntersecting)observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0, rootMargin: '0px 0px -72px 0px' });
    for (const section of sections) {
      section.classList.add('keep-motion');
      section.dataset.reveal = 'true';
      // Avoid a flash on content already visible, including direct anchor navigation.
      const bounds = section.parentElement!.getBoundingClientRect();
      section.dataset.revealed = String(bounds.top < innerHeight - 72 && bounds.bottom > 0);
      observer.observe(section.parentElement!);
    }
    return () => { observer.disconnect(); for (const section of sections) { section.classList.remove('keep-motion'); delete section.dataset.reveal; delete section.dataset.revealed; } };
  }, [once]);
  return <span ref={marker} hidden />;
}
