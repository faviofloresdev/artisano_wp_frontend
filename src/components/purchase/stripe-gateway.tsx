'use client';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {loadStripe, type StripeCheckoutLoadActionsSuccess, type StripePaymentElement} from '@stripe/stripe-js';
import {useRouter} from 'next/navigation';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/routes';
import styles from './purchase.module.css';
import {PurchaseLegalNotice} from './purchase-legal-notice';

export function StripeGateway({locale, clientSecret, orderId, onBusyChange}: {
  locale: Locale; clientSecret: string; orderId: string; onBusyChange?: (busy: boolean) => void;
}) {
  const root = useRef<HTMLDivElement>(null), actions = useRef<StripeCheckoutLoadActionsSuccess | null>(null);
  const router = useRouter(), lock = useRef(false), mounted = useRef(false);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState(''), [attempt, setAttempt] = useState(0);
  const [paying, setPaying] = useState(false), [total, setTotal] = useState('');
  const es = locale === 'es';

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { onBusyChange?.(paying); return () => onBusyChange?.(false); }, [paying, onBusyChange]);
  useEffect(() => {
    let disposed = false, expired = false, element: StripePaymentElement | undefined;
    actions.current = null; setLoading(true); setLoadError(false); setMessage(''); setTotal('');
    const fail = () => { if (!disposed) { setLoadError(true); setLoading(false); } };
    const timer = setTimeout(() => { expired = true; fail(); }, 25000);
    void (async () => {
      try {
        const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
        if (!key.startsWith('pk_test_')) throw Error('Invalid payment configuration');
        const stripe = await loadStripe(key, {locale});
        if (disposed || expired) return;
        if (!stripe) throw Error('Payment SDK unavailable');
        const checkout = stripe.initCheckoutElementsSdk({clientSecret, elementsOptions: {
          appearance: {theme: 'stripe', variables: {
            colorPrimary: '#b20d25', colorText: '#30271f', colorBackground: '#ffffff',
            colorDanger: '#b20d25', fontFamily: 'Arial, sans-serif', fontSizeBase: '16px',
            borderRadius: '8px', spacingUnit: '4px',
          }, rules: {'.Input': {border: '1px solid #d9c9b9', boxShadow: 'none'},
            '.Input:focus': {borderColor: '#b20d25', boxShadow: '0 0 0 2px #b20d251a'},
            '.Label': {fontWeight: '600', marginBottom: '8px'}}}, loader: 'auto',
        }});
        const result = await checkout.loadActions();
        if (disposed || expired) return;
        if (result.type !== 'success') throw Error('Payment session unavailable');
        const updateTotal = () => {
          const session = result.actions.getSession();
          if (session.livemode || session.currency.toLowerCase() !== 'usd') throw Error('Invalid payment session');
          if (!disposed && !expired) setTotal(session.total.total.amount);
        };
        updateTotal(); actions.current = result.actions;
        checkout.on('change', () => { try { updateTotal(); } catch { actions.current = null; fail(); } });
        element = checkout.createPaymentElement({layout: 'tabs', wallets: {link: 'never'}});
        element.on('ready', () => { if (!disposed && !expired) { setLoading(false); clearTimeout(timer); } });
        element.on('loaderror', () => { clearTimeout(timer); fail(); });
        if (!root.current) throw Error('Payment container unavailable');
        element.mount(root.current);
      } catch { clearTimeout(timer); fail(); }
    })();
    return () => { disposed = true; clearTimeout(timer); actions.current = null; element?.destroy(); };
  }, [clientSecret, locale, attempt]);

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || loading || loadError || !actions.current) return;
    lock.current = true; setPaying(true); setMessage('');
    try {
      const result = await actions.current.confirm({redirect: 'if_required'});
      if (!mounted.current) return;
      if (result.type === 'error') { setMessage(result.error.message); return; }
      router.push(`${href(locale, 'confirmation')}?id=${orderId}`);
    } catch {
      if (mounted.current) setMessage(es
        ? 'No pudimos confirmar el resultado. Consulta el estado de tu pedido antes de intentar otro pago.'
        : 'We could not confirm the result. Check your order status before attempting another payment.');
    } finally { lock.current = false; if (mounted.current) setPaying(false); }
  }

  return <div className={styles.gateway} data-stripe-gateway data-stripe-elements>
    {loading && !loadError && <p role="status">{es ? 'Cargando el formulario seguro…' : 'Loading the secure payment form…'}</p>}
    {loadError && <div role="alert"><p>{es
      ? 'No pudimos cargar el formulario de pago. Comprueba tu conexión y vuelve a intentarlo. Tu pedido se conserva.'
      : 'We could not load the payment form. Check your connection and try again. Your order is saved.'}</p>
      <button type="button" className={`brand-cta ${styles.primary}`} onClick={() => setAttempt(n => n + 1)}>{es ? 'Reintentar carga' : 'Retry loading'}</button></div>}
    <form onSubmit={pay} className={styles.elementForm} hidden={loadError} aria-busy={paying}>
      <div ref={root}/>
      {!loading && <>
        {message && <p role="alert" className={styles.error}>{message}</p>}
        <PurchaseLegalNotice locale={locale}/>
        <button type="submit" className={`brand-cta ${styles.primary}`} disabled={paying || !total}>
          {paying ? (es ? 'Procesando pago…' : 'Processing payment…') : `${es ? 'Pagar' : 'Pay'} ${total}`}
        </button>
        <p className={styles.paymentSecurity}>{es ? 'Pago cifrado y procesado por Stripe.' : 'Encrypted payment processed by Stripe.'}</p>
        {message && <button type="button" className={styles.remove} disabled={paying} onClick={() => router.push(`${href(locale, 'confirmation')}?id=${orderId}`)}>{es ? 'Consultar estado del pedido' : 'Check order status'}</button>}
      </>}
    </form>
  </div>;
}
