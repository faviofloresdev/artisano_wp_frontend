'use client';
import { useEffect,useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';
import {executeContactCaptcha,prepareContactCaptcha} from '@/lib/recaptcha';

type Field = 'name' | 'email' | 'subject' | 'message' | 'consent';
export function ContactForm({ locale,captchaKey='' }: { locale: Locale;captchaKey?:string }) {
  const t = copy[locale];
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const locked = useRef(false);
  const retry=useRef<{signature:string;id:string}|null>(null);
  const [accepted,setAccepted]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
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
    setErrors(next); setStatus('');setAccepted(false);
    const first = Object.keys(next)[0];
    if (first) { form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    locked.current = true; setSending(true);
    try {
      const payload={name:value('name'),email:value('email'),subject:value('subject'),message:value('message'),consent:true,locale,company:value('company')};
      const signature=JSON.stringify(payload);if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
      const captchaToken=await executeContactCaptcha(captchaKey);
      const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':retry.current.id},body:JSON.stringify({...payload,captchaToken}),signal:AbortSignal.timeout(20000)});
      const receipt=await response.json();
      if(response.status===200&&receipt.status==='accepted'){setAccepted(true);setStatus(locale==='es'?'Tu consulta fue enviada a nuestro equipo. Gracias por escribirnos.':'Your inquiry was sent to our team. Thank you for getting in touch.');form.reset();retry.current=null;}
      else if(response.status===202)setStatus(locale==='es'?'Tu consulta se está procesando. Espera un momento antes de reintentar.':'Your inquiry is being processed. Please wait a moment before retrying.');
      else if(response.status===429)setStatus(locale==='es'?'Has realizado varios intentos. Espera unos minutos antes de reintentar; tus datos siguen aquí.':'You have made several attempts. Wait a few minutes before retrying; your information is still here.');
      else if(response.status===409)setStatus(locale==='es'?'No podemos confirmar este intento automáticamente. Conserva tu mensaje y contáctanos por nuestros otros canales.':'We cannot confirm this attempt automatically. Keep your message and contact us through our other channels.');
      else throw Error(receipt.code||'CONTACT_UNAVAILABLE');
    } catch(error){setStatus(error instanceof Error&&error.message==='CONTACT_VERIFICATION_FAILED'?(locale==='es'?'No pudimos verificar el envío. Comprueba tu conexión y vuelve a intentarlo; tus datos siguen aquí.':'We could not verify your submission. Check your connection and try again; your information is still here.'):t.formError);}
    finally { locked.current = false; setSending(false); }
  }
  const field = (name: Exclude<Field, 'consent'>, label: string, maxLength: number, multiline = false) => <div className="form-field">
    <label htmlFor={name}>{label} <span aria-hidden="true">*</span></label>
    {multiline ? <textarea id={name} name={name} rows={6} maxLength={maxLength} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} /> : <input id={name} name={name} type={name === 'email' ? 'email' : 'text'} autoComplete={name === 'name' || name === 'email' ? name : undefined} maxLength={maxLength} required aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} />}
    {errors[name] && <p id={`${name}-error`} className="field-error">{errors[name]}</p>}
  </div>;
  return <form method="post" action="/api/contact" noValidate onSubmit={submit} onFocusCapture={()=>{void prepareContactCaptcha(captchaKey).catch(()=>{});}} onChange={()=>{if(accepted){setAccepted(false);setStatus('');}}} className="contact-form" aria-busy={sending}>
    <noscript><p>{locale==='es'?'Activa JavaScript para enviar el formulario o utiliza nuestros otros canales de contacto.':'Enable JavaScript to send the form or use our other contact channels.'}</p></noscript>
    <div className="contact-honeypot" aria-hidden="true"><label htmlFor="contact-company">Company</label><input id="contact-company" name="company" tabIndex={-1} autoComplete="off" maxLength={100}/></div>
    <div className="form-two-columns">{field('name', t.name, 100)}{field('email', t.email, 254)}</div>
    {field('subject', t.subject, 120)}{field('message', t.message, 2000, true)}
    <div className="form-field"><label className="consent-label"><input type="checkbox" name="consent" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-error' : undefined} />
      <span>{locale === 'es' ? 'Acepto que se utilicen estos datos para atender mi consulta.' : 'I agree to my data being used to respond to this inquiry.'} <Link href={href(locale, 'privacy')} className="text-link">{t.privacy}</Link></span></label>
      {errors.consent && <p id="consent-error" className="field-error">{errors.consent}</p>}
    </div>
    <p className="form-service-note">{locale==='es'?'Este sitio está protegido por reCAPTCHA. Se aplican la ':'This site is protected by reCAPTCHA. The Google '}<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">{locale==='es'?'Política de privacidad':'Privacy Policy'}</a>{locale==='es'?' y los ':' and '}<a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">{locale==='es'?'Términos del servicio de Google.':'Terms of Service apply.'}</a></p>
    <Button type="submit" disabled={!ready||sending}>{sending ? t.sending : t.send}</Button>
    <p role="status" aria-live="polite" data-contact-result={accepted?'accepted':status?'notice':undefined} className={status ? 'form-status' : ''}>{status}</p>
  </form>;
}
