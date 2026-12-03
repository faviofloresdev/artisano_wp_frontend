import Link from 'next/link';
import type { Metadata } from 'next';
import { buttonVariants } from '@/components/ui/button';
export const metadata: Metadata = { title: 'ARTISANO · Español / English', robots: { index: false, follow: true } };
export default function LanguagePage() {
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
    <img src="/brand/artisano-wordmark.png" width="180" height="60" alt="ARTISANO" className="mb-6" />
    <h1 className="text-4xl font-semibold leading-tight">Bienvenido.<br /><span lang="en">Welcome.</span></h1>
    <p className="mt-5 text-lg">Elige tu idioma. <span lang="en">Choose your language.</span></p>
    <nav aria-label="Language / Idioma" className="mt-8 flex flex-wrap gap-4">
      <Link href="/es" lang="es" className={buttonVariants()}>Español</Link>
      <Link href="/en" lang="en" className={buttonVariants({ variant: 'outline' })}>English</Link>
    </nav>
  </main>;
}
