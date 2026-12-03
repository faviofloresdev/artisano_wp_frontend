'use client';
import '../globals.css';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { messages } from '@/lib/i18n';

export default function CatalogError() {
  const params = useParams<{ locale: string }>();
  const locale = params.locale === 'es' ? 'es' : 'en';
  return <section aria-live="polite" className="site-container section-pad">
    <h1 className="text-2xl font-semibold">{locale === 'es' ? 'No pudimos cargar el catálogo' : 'We could not load the catalog'}</h1>
    <p className="my-5 leading-relaxed">{messages[locale].unavailable}</p>
    <Button onClick={() => window.location.reload()}>{locale === 'es' ? 'Reintentar' : 'Try again'}</Button>
  </section>;
}
