'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';

type Field = 'name' | 'email' | 'subject' | 'message' | 'consent';
export function ContactForm({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const locked = useRef(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    const next: Partial<Record<Field, string>> = {};
    if (value('name').length < 2 || value('name').length > 100) next.name = t.nameError;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value('email')) || value('email').length > 254) next.email = t.emailError;
    if (value('subject').length < 3 || value('subject').length > 120) next.subject = t.subjectError;
    if (value('message').length < 10 || value('message').length > 2000) next.message = t.messageError;
    if (!data.get('consent')) next.consent = t.consentError;
    setErrors(next); setStatus('');
    const first = Object.keys(next)[0];
    if (first) { form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    locked.current = true; setSending(true);
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: value('name'), email: value('email'), subject: value('subject'), message: value('message'), consent: true, locale }), signal: AbortSignal.timeout(8000) });
      // No delivery integration is configured yet. Never report success on an unverified response.
      if (!response.ok) throw new Error('Delivery unavailable');
      throw new Error('Delivery receipt not implemented');
    } catch { setStatus(t.formError); }
    finally { locked.current = false; setSending(false); }
  }
  const field = (name: Exclude<Field, 'consent'>, label: string, maxLength: number, multiline = false) => <div className="form-field">
    <label htmlFor={name}>{label} <span aria-hidden="true">*</span></label>
    {multiline ? <textarea id={name} name={name} rows={6} maxLength={maxLength} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} /> : <input id={name} name={name} type={name === 'email' ? 'email' : 'text'} autoComplete={name === 'name' || name === 'email' ? name : undefined} maxLength={maxLength} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} />}
    {errors[name] && <p id={`${name}-error`} className="field-error">{errors[name]}</p>}
  </div>;
  return <form noValidate onSubmit={submit} className="contact-form" aria-busy={sending}>
    <div className="form-two-columns">{field('name', t.name, 100)}{field('email', t.email, 254)}</div>
    {field('subject', t.subject, 120)}{field('message', t.message, 2000, true)}
    <div className="form-field"><label className="consent-label"><input type="checkbox" name="consent" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-error' : undefined} />
      <span>{locale === 'es' ? 'Acepto que se utilicen estos datos para atender mi consulta.' : 'I agree to my data being used to respond to this inquiry.'} <Link href={href(locale, 'privacy')} className="text-link">{t.privacy}</Link></span></label>
      {errors.consent && <p id="consent-error" className="field-error">{errors.consent}</p>}
    </div>
    <p className="form-service-note">{t.formUnavailable}</p>
    <Button type="submit" disabled={sending}>{sending ? t.sending : t.send}</Button>
    <p role="status" aria-live="polite" className={status ? 'form-status' : ''}>{status}</p>
  </form>;
}
