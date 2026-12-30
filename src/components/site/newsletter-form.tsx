'use client';

import { useRef, useState } from 'react';
import {TurnstileField,type TurnstileHandle} from './turnstile-field';
import Link from 'next/link';
import { href } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';
import { contentText, type ContentSection } from '@/lib/web-content-shared';

const messages = {
  es: {
    title: 'Un poquito de ARTISANO en tu correo.',
    description: 'Recibe nuestras novedades y conoce nuevos sabores.',
    email: 'Correo electrónico', placeholder: 'Tu correo electrónico', submit: 'Suscribirme',
    consent: 'Quiero recibir novedades de ARTISANO por correo.', privacy: 'Política de privacidad',
    emailError: 'Ingresa un correo electrónico válido.', consentError: 'Confirma que deseas recibir nuestras novedades.',
    unavailable: 'No pudimos completar tu suscripción. Inténtalo más tarde.',
  },
  en: {
    title: 'A little ARTISANO in your inbox.',
    description: 'Get our latest news and discover new flavors.',
    email: 'Email address', placeholder: 'Your email address', submit: 'Subscribe',
    consent: 'I want to receive ARTISANO news by email.', privacy: 'Privacy policy',
    emailError: 'Enter a valid email address.', consentError: 'Confirm that you want to receive our news.',
    unavailable: 'We could not complete your subscription. Please try again later.',
  },
} as const;

export function NewsletterForm({ locale, content, captchaKey='' }: { locale: Locale; content?: ContentSection | null; captchaKey?:string }) {
  const t = {...messages[locale],title:contentText(content,'title',messages[locale].title),description:contentText(content,'primaryLabel',messages[locale].description),submit:contentText(content,'secondaryLabel',messages[locale].submit)};
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({});
  const [status, setStatus] = useState('');
  const [sending,setSending]=useState(false),[accepted,setAccepted]=useState(false);
  const captcha=useRef<TurnstileHandle>(null),locked=useRef(false),retry=useRef<{signature:string;id:string}|null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(locked.current)return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get('email') ?? '').trim();
    const next: typeof errors = {};
    if (email.length > 200 || !/^[^\s@<>\x00-\x1f]+@[^\s@<>\x00-\x1f]+\.[^\s@<>\x00-\x1f]+$/.test(email)) next.email = t.emailError;
    if (!data.get('consent')) next.consent = t.consentError;
    setErrors(next);
    setStatus('');
    if (next.email || next.consent) {
      form.querySelector<HTMLInputElement>(`[name="${next.email ? 'email' : 'consent'}"]`)?.focus();
      return;
    }
    locked.current=true;setSending(true);setAccepted(false);
    try{
      const payload={email:email.toLowerCase(),locale,consent:true},signature=JSON.stringify(payload);
      if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
      const captchaToken=await captcha.current!.execute();
      const response=await fetch('/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':retry.current.id},body:JSON.stringify({...payload,captchaToken}),signal:AbortSignal.timeout(20000)});
      const receipt=await response.json();
      if(response.status===200&&receipt.status==='accepted'){
        setAccepted(true);setStatus(locale==='es'?'¡Listo! Ya estás suscrito a las novedades de ARTISANO.':'You’re subscribed to ARTISANO news. Thank you!');form.reset();retry.current=null;
      }else if(response.status===202)setStatus(locale==='es'?'Estamos procesando tu suscripción. Espera un momento antes de reintentar.':'We’re processing your subscription. Please wait a moment before retrying.');
      else if(response.status===429)setStatus(locale==='es'?'Has realizado varios intentos. Espera unos minutos antes de reintentar.':'You have made several attempts. Please wait a few minutes before retrying.');
      else if(response.status===403)throw Error('CONTACT_VERIFICATION_FAILED');
      else throw Error('NEWSLETTER_UNAVAILABLE');
    }catch(error){setStatus(error instanceof Error&&error.message==='CONTACT_VERIFICATION_FAILED'?(locale==='es'?'No pudimos verificar tu suscripción. Comprueba tu conexión y vuelve a intentarlo.':'We could not verify your subscription. Check your connection and try again.'):t.unavailable);}
    finally{locked.current=false;setSending(false);}
  }

  return <section className="footer-newsletter" aria-labelledby="newsletter-title">
    <div><h2 id="newsletter-title">{t.title}</h2><p>{t.description}</p></div>
    <form className="newsletter-form" onSubmit={submit} noValidate aria-busy={sending} onChange={()=>{if(accepted){setAccepted(false);setStatus('');}}}>
      <label htmlFor="newsletter-email">{t.email}</label>
      <div className="newsletter-fields">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" maxLength={200} required disabled={sending} placeholder={t.placeholder} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'newsletter-email-error' : undefined} />
        <button type="submit" className="brand-cta" disabled={sending}>{sending?(locale==='es'?'Suscribiendo…':'Subscribing…'):t.submit}<span aria-hidden="true"> →</span></button>
      </div>
      {errors.email && <p className="newsletter-error" id="newsletter-email-error">{errors.email}</p>}
      <label className="newsletter-consent" htmlFor="newsletter-consent">
        <input id="newsletter-consent" name="consent" type="checkbox" required disabled={sending} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'newsletter-consent-error' : undefined} />
        <span>{t.consent}</span>
      </label>
      <Link className="newsletter-privacy" href={content?.secondaryHref || href(locale, 'privacy')}>{t.privacy}</Link>
      {errors.consent && <p className="newsletter-error" id="newsletter-consent-error">{errors.consent}</p>}
      <TurnstileField ref={captcha} siteKey={captchaKey} action="newsletter" locale={locale}/>
      <p className="newsletter-status" role="status" aria-live="polite" data-newsletter-accepted={accepted}>{status}</p>
    </form>
  </section>;
}
