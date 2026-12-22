'use client';

import { useState } from 'react';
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

export function NewsletterForm({ locale, content }: { locale: Locale; content?: ContentSection | null }) {
  const t = {...messages[locale],title:contentText(content,'title',messages[locale].title),description:contentText(content,'primaryLabel',messages[locale].description),submit:contentText(content,'secondaryLabel',messages[locale].submit)};
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({});
  const [status, setStatus] = useState('');

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get('email') ?? '').trim();
    const next: typeof errors = {};
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t.emailError;
    if (!data.get('consent')) next.consent = t.consentError;
    setErrors(next);
    setStatus('');
    if (next.email || next.consent) {
      form.querySelector<HTMLInputElement>(`[name="${next.email ? 'email' : 'consent'}"]`)?.focus();
      return;
    }
    // Subscriber persistence is not implemented yet. Never simulate a successful signup,
    // store personal data in the browser, or send it to an unconfigured service.
    setStatus(t.unavailable);
  }

  return <section className="footer-newsletter" aria-labelledby="newsletter-title">
    <div><h2 id="newsletter-title">{t.title}</h2><p>{t.description}</p></div>
    <form className="newsletter-form" onSubmit={submit} noValidate>
      <label htmlFor="newsletter-email">{t.email}</label>
      <div className="newsletter-fields">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" maxLength={254} required placeholder={t.placeholder} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'newsletter-email-error' : undefined} />
        <button type="submit" className="brand-cta">{t.submit}<span aria-hidden="true"> →</span></button>
      </div>
      {errors.email && <p className="newsletter-error" id="newsletter-email-error">{errors.email}</p>}
      <label className="newsletter-consent" htmlFor="newsletter-consent">
        <input id="newsletter-consent" name="consent" type="checkbox" required aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'newsletter-consent-error' : undefined} />
        <span>{t.consent}</span>
      </label>
      <Link className="newsletter-privacy" href={content?.secondaryHref || href(locale, 'privacy')}>{t.privacy}</Link>
      {errors.consent && <p className="newsletter-error" id="newsletter-consent-error">{errors.consent}</p>}
      <p className="newsletter-status" role="status" aria-live="polite">{status}</p>
    </form>
  </section>;
}
