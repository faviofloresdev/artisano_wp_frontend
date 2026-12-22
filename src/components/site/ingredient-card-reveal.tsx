'use client';

import {useEffect,useRef} from 'react';

/** Enhance each card independently; server-rendered and no-JS content stays visible. */
export function IngredientCardReveal(){
 const marker=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const grid=marker.current?.parentElement;
  if(!grid||!('IntersectionObserver' in window))return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(reduced.matches)return;
  const cards=[...grid.querySelectorAll<HTMLElement>(':scope > section')];
  const observer=new IntersectionObserver(entries=>{
   const entering=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>cards.indexOf(a.target as HTMLElement)-cards.indexOf(b.target as HTMLElement));
   entering.forEach((entry,index)=>{
    const card=entry.target as HTMLElement;
    card.style.setProperty('--ingredient-delay',`${Math.min(index,7)*80}ms`);
    card.dataset.ingredientVisible='true';
    observer.unobserve(card);
   });
  },{threshold:.12,rootMargin:'0px 0px -24px 0px'});
  for(const card of cards){card.dataset.ingredientReveal='true';card.dataset.ingredientVisible='false';observer.observe(card);}
  const revealAll=()=>{if(reduced.matches){observer.disconnect();for(const card of cards)card.dataset.ingredientVisible='true';}};
  reduced.addEventListener('change',revealAll);
  return()=>{observer.disconnect();reduced.removeEventListener('change',revealAll);for(const card of cards){delete card.dataset.ingredientReveal;delete card.dataset.ingredientVisible;card.style.removeProperty('--ingredient-delay');}};
 },[]);
 return <span ref={marker} hidden/>;
}
