'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { copy } from '@/lib/site-copy';
import { href, translatedPath, type Section } from '@/lib/routes';
import type { Locale } from '@/lib/i18n';

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const links: { section?: Section; label: string }[] = [
    { label: t.home }, { section: 'shop', label: t.shop }, { section: 'stores', label: t.stores }, { section: 'about', label: t.about }, { section: 'contact', label: t.contact },
  ];
  return <>
    <div className="announcement">{t.shippingNote}</div>
    <header className="site-header">
      <div className="site-container header-inner">
        <Link href={href(locale)} aria-label={`ARTISANO — ${t.home}`} onClick={() => setOpen(false)}>
          <Image src="/brand/artisano-wordmark.png" alt="ARTISANO" width={819} height={273} className="wordmark" priority />
        </Link>
        <button ref={toggle} className="menu-toggle" aria-expanded={open} aria-controls="main-navigation" aria-label={open ? t.close : t.menu} onClick={() => setOpen(!open)}>
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>
        <nav id="main-navigation" className={`main-navigation ${open ? 'is-open' : ''}`} aria-label={locale === 'es' ? 'Navegación principal' : 'Main navigation'}>
          {links.map(item => <Link key={item.label} href={href(locale, item.section)} aria-current={pathname === href(locale, item.section) ? 'page' : undefined} onClick={() => setOpen(false)}>{item.label}</Link>)}
        </nav>
        <div className="header-tools">
          <Link href={translatedPath(locale === 'es' ? 'en' : 'es', pathname)} hrefLang={locale === 'es' ? 'en' : 'es'} aria-label={t.language} onClick={() => setOpen(false)}>{locale === 'es' ? 'EN' : 'ES'}</Link>
          <Link href={href(locale, 'cart')} className="cart-link" aria-label={t.cart} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 7h14l-2 10H8L5 3H2" /><circle cx="9" cy="21" r="1" /><circle cx="17" cy="21" r="1" /></svg>
            <span className="cart-label">{t.cart}</span>
          </Link>
        </div>
      </div>
    </header>
  </>;
}
