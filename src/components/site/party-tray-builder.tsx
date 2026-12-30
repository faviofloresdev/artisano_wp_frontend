'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { href } from '@/lib/routes';
import type { ContentSection } from '@/lib/web-content-shared';
import { CardReveal } from './card-reveal';
import { SocialIcon } from './social-icon';
import styles from './catering-page.module.css';

export function PartyTrayBuilder({ locale, trays, sizes, whatsapp, whatsappLabel, instagram }: { locale: Locale; trays: ContentSection; sizes?: ContentSection; whatsapp?: string; whatsappLabel?: string; instagram?: string }) {
 const es = locale === 'es', options = (trays.items || []).filter(item => item.title?.trim()), quantities = (sizes?.items || []).filter(item => item.title?.trim());
 const [trayIndex, setTrayIndex] = useState(0), [sizeIndex, setSizeIndex] = useState(0);
 const [filling, setFilling] = useState<'chicken' | 'beef'>('chicken');
 const fillingLabel = filling === 'chicken' ? (es ? 'Pollo' : 'Chicken') : (es ? 'Carne de res' : 'Beef');
 const [eventDate, setEventDate] = useState(''), [guests, setGuests] = useState('');
 const guestsInvalid = guests !== '' && (!Number.isSafeInteger(Number(guests)) || Number(guests) < 1);
 const dateInvalid = eventDate !== '' && (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !Number.isFinite(new Date(`${eventDate}T12:00:00`).getTime()));
 const detailsInvalid = guestsInvalid || dateInvalid;
 const formattedDate = eventDate && !dateInvalid ? new Intl.DateTimeFormat(es ? 'es-US' : 'en-US', { dateStyle: 'long' }).format(new Date(`${eventDate}T12:00:00`)) : '';
 const tray = options[trayIndex] || options[0], size = quantities[sizeIndex] || quantities[0];
 if (!tray) return null;
 const selection = `${tray.title}${size ? ` · ${size.title} ${size.subtitle || ''}` : ''} · ${fillingLabel}`;
 let inquiry: string | undefined;
 try {
  const url = new URL(whatsapp || '');
  if (url.protocol === 'https:' && ['wa.me', 'api.whatsapp.com'].includes(url.hostname) && !url.username && !url.password) {
   url.searchParams.set('text', es ? `Hola, me interesa ${tray.title}${size ? ` de ${size.title} ${size.subtitle || 'unidades'}` : ''}. Quisiera consultar disponibilidad y precio para mi evento.` : `Hi, I'm interested in the ${tray.title}${size ? ` with ${size.title} ${size.subtitle || 'pieces'}` : ''}. I'd like to ask about availability and pricing for my event.`);
   const details = [`${es ? 'Relleno' : 'Filling'}: ${fillingLabel}.`, formattedDate && `${es ? 'Fecha del evento' : 'Event date'}: ${formattedDate}.`, guests && !guestsInvalid && `${es ? 'Número de personas' : 'Number of guests'}: ${Number(guests)}.`].filter(Boolean);
   if (details.length) url.searchParams.set('text', `${url.searchParams.get('text')}\n${details.join('\n')}`);
   inquiry = url.href;
  }
 } catch { /* Fall back to the maintained contact page. */ }
 return <div data-party-tray-builder>
  <fieldset className={styles.trayOptions}><legend className="sr-only">{es ? 'Elige tu bandeja' : 'Choose your tray'}</legend><CardReveal selector=":scope > label"/>{options.map((item, index) => <label className={styles.trayCard} key={index} data-party-tray data-selected={index === trayIndex}>
   <input type="radio" name="party-tray" className="sr-only" value={index} checked={index === trayIndex} onChange={() => setTrayIndex(index)}/>
   {item.imageUrl && <div className={styles.trayImage}><Image src={item.imageUrl} alt={item.imageAlt || ''} fill sizes="(max-width: 760px) 100vw, 33vw" unoptimized={item.imageUrl.startsWith('https://')}/></div>}
   <div className={styles.trayCopy}><div className={styles.trayName}><h3>{item.title}</h3><span className={styles.check} aria-hidden="true">{index === trayIndex && <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12 4 4L19 6"/></svg>}</span></div><p>{item.text}</p><span className={styles.choose}>{index === trayIndex ? (es ? 'Tu elección' : 'Your choice') : trays.primaryLabel || (es ? 'Elegir esta bandeja' : 'Choose this tray')}<span aria-hidden="true">→</span></span></div>
  </label>)}</fieldset>
  {!!quantities.length && <fieldset className={styles.sizes}><legend className="sr-only">{sizes?.title || (es ? 'Cantidad de unidades' : 'Unit count')}</legend><div className={styles.sizeCopy}><span className={styles.step}>02</span><div><h3>{sizes?.title}</h3><p>{sizes?.text}</p></div></div><div className={styles.sizeOptions}>{quantities.map((item, index) => <label key={index} className={styles.size} data-party-size data-selected={index === sizeIndex}><input className="sr-only" type="radio" name="party-size" value={index} checked={index === sizeIndex} onChange={() => setSizeIndex(index)}/><strong>{item.title}</strong><span>{item.subtitle}</span></label>)}</div></fieldset>}
  <fieldset className={styles.sizes}><legend className="sr-only">{es ? 'Elige el relleno' : 'Choose the filling'}</legend><div className={styles.sizeCopy}><span className={styles.step}>03</span><div><h3>{es ? 'Elige el relleno' : 'Choose the filling'}</h3><p>{es ? 'Pollo o carne de res para tu bandeja.' : 'Chicken or beef for your tray.'}</p></div></div><div className={styles.fillingOptions}>{(['chicken', 'beef'] as const).map(value => <label key={value} className={styles.filling} data-party-filling data-selected={filling === value}><input className="sr-only" type="radio" name="party-filling" value={value} checked={filling === value} onChange={() => setFilling(value)}/><strong>{value === 'chicken' ? (es ? 'Pollo' : 'Chicken') : (es ? 'Carne de res' : 'Beef')}</strong></label>)}</div></fieldset>
  <fieldset className={styles.eventDetails}>
   <legend>{es ? 'Cuéntanos sobre tu evento' : 'Tell us about your event'}</legend>
   <p id="catering-event-help">{es ? 'Opcional. Incluiremos estos datos en el mensaje que elijas enviar por WhatsApp para coordinar tu pedido. La consulta no reserva una fecha.' : 'Optional. We’ll include these details in the message you choose to send through WhatsApp to arrange your order. An inquiry does not reserve a date.'} <Link href={href(locale,'privacy')}>{es?'Política de privacidad':'Privacy policy'}</Link></p>
   <div className={styles.eventFields}>
    <label htmlFor="catering-event-date">{es ? 'Fecha del evento' : 'Event date'}<input id="catering-event-date" type="date" min="0001-01-01" max="9999-12-31" value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={dateInvalid || undefined} aria-describedby={dateInvalid ? 'catering-date-error' : 'catering-event-help'}/>{dateInvalid && <span id="catering-date-error" className={styles.fieldError} role="alert">{es ? 'Ingresa una fecha válida con un año de cuatro dígitos.' : 'Enter a valid date with a four-digit year.'}</span>}</label>
    <label htmlFor="catering-guests">{es ? 'Número de personas' : 'Number of guests'}<input id="catering-guests" type="number" min="1" step="1" inputMode="numeric" placeholder={es ? 'Ej. 25' : 'E.g. 25'} value={guests} onChange={event => setGuests(event.target.value)} aria-invalid={guestsInvalid || undefined} aria-describedby={guestsInvalid ? 'catering-guests-error' : 'catering-event-help'}/>{guestsInvalid && <span id="catering-guests-error" className={styles.fieldError} role="alert">{es ? 'Ingresa un número entero de personas mayor que cero.' : 'Enter a whole number of guests greater than zero.'}</span>}</label>
   </div>
  </fieldset>
  <div className={styles.inquiry} data-catering-inquiry><div><p className={styles.eyebrow}>{es ? 'TU PRÓXIMA CELEBRACIÓN EMPIEZA AQUÍ' : 'YOUR NEXT CELEBRATION STARTS HERE'}</p><p className={styles.selection} aria-live="polite" aria-atomic="true">{selection}</p><p>{es ? 'Consulta disponibilidad y precio con nuestro equipo.' : 'Ask our team about availability and pricing.'}</p></div><div className={styles.inquiryActions}>{inquiry ? <a className="brand-cta" data-catering-whatsapp href={detailsInvalid ? undefined : inquiry} aria-disabled={detailsInvalid || undefined} onClick={event => { if (detailsInvalid) { event.preventDefault(); document.getElementById(dateInvalid ? 'catering-event-date' : 'catering-guests')?.focus(); } }} target="_blank" rel="noopener noreferrer"><SocialIcon network="whatsapp"/>{whatsappLabel || (es ? 'Consultar por WhatsApp' : 'Ask us on WhatsApp')}</a> : <Link href={href(locale, 'contact')} className="brand-cta">{es ? 'Consultar mi pedido' : 'Ask about my order'}</Link>}{instagram && <a className={styles.lightLink} href={instagram} target="_blank" rel="noopener noreferrer"><SocialIcon network="instagram"/>{es ? 'Pedir por Instagram' : 'Order through Instagram'}</a>}</div></div>
 </div>;
}
