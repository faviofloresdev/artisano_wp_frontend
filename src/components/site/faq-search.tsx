'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { filterFaq, type FaqGroup } from '@/lib/faq-search';
import styles from './help-page.module.css';

export function FaqSearch({ locale, groups }: { locale: Locale; groups: FaqGroup[] }) {
 const es = locale === 'es';
 const [query, setQuery] = useState('');
 const [ready, setReady] = useState(false);
 const input = useRef<HTMLInputElement>(null);
 const visible = filterFaq(groups, query);
 const count = visible.reduce((total, group) => total + group.items.length, 0);
 const searching = query.trim().length > 0;

 useEffect(() => {
  setReady(true);
  function fromHash() {
   const id = window.location.hash.slice(1);
   if (groups.some(group => group.id === id)) {
    setQuery('');
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
   }
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);
  return () => window.removeEventListener('hashchange', fromHash);
 }, [groups]);

 function clear() {
  setQuery('');
  input.current?.focus({ preventScroll: true });
 }

 return <div className={styles.answers} data-faq-search>
  <form className={styles.searchForm} role="search" onSubmit={event => event.preventDefault()}>
   <label htmlFor="faq-search" className={styles.searchLabel}>{es ? '¿Qué necesitas saber?' : 'What would you like to know?'}</label>
   <div className={styles.searchControl}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
    <input ref={input} id="faq-search" type="search" value={query} maxLength={160} disabled={!ready} onChange={event => setQuery(event.target.value)} placeholder={es ? 'Buscar una pregunta…' : 'Search questions…'} aria-describedby="faq-search-status"/>
    {query && <button type="button" onClick={clear} aria-label={es ? 'Limpiar búsqueda' : 'Clear search'}>×</button>}
   </div>
   <p id="faq-search-status" role="status" aria-live="polite" aria-atomic="true">{searching ? <>{count} {es ? (count === 1 ? 'respuesta encontrada' : 'respuestas encontradas') : (count === 1 ? 'answer found' : 'answers found')}</> : es ? 'Busca por ingredientes, preparación o envíos.' : 'Search ingredients, preparation or delivery.'}</p>
   <noscript><p>{es ? 'Activa JavaScript para buscar. También puedes leer las preguntas a continuación.' : 'Enable JavaScript to search, or browse the questions below.'}</p></noscript>
  </form>

  {!searching && groups.length > 1 && <nav className={styles.topics} aria-label={es ? 'Temas de ayuda' : 'Help topics'}>
   {groups.map(group => <a href={`#${group.id}`} key={group.id}>{group.label}<span>{group.items.length}</span></a>)}
  </nav>}

  <div className={styles.groupList}>
   {visible.map(group => <section id={group.id} data-faq-group={group.id} className={styles.group} key={group.id} aria-labelledby={`faq-${group.id}-title`}>
    <div className={styles.groupHeading}>
     <h2 id={`faq-${group.id}-title`}>{group.label}</h2>
     <span>{group.items.length} {es ? (group.items.length === 1 ? 'pregunta' : 'preguntas') : (group.items.length === 1 ? 'question' : 'questions')}</span>
    </div>
    {(group.label !== group.title || group.text) && <div className={styles.groupIntro}>{group.label !== group.title && <p>{group.title}</p>}{group.text && <p>{group.text}</p>}</div>}
    <div className={styles.groupBody}>
     {group.items.map((item, index) => <details data-faq-question key={item.title + index} className={styles.question}>
      <summary><h3>{item.title}</h3><svg className={styles.expand} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <div className={styles.answer}><p>{item.text}</p></div>
     </details>)}
    </div>
   </section>)}
  </div>
  {!count && <div className={styles.empty} data-faq-empty><h2>{es ? 'No encontramos una respuesta.' : 'No answers found.'}</h2><p>{es ? 'Prueba con otras palabras o escríbenos desde Contacto.' : 'Try different words or get in touch through Contact.'}</p>{query && <button className={styles.clearSearch} type="button" onClick={clear}>{es ? 'Ver todas las preguntas' : 'Show all questions'}</button>}</div>}
 </div>;
}
