'use client';
import{useEffect,useRef,useState}from'react';
import{loadStripe,type StripeEmbeddedCheckout}from'@stripe/stripe-js';
import{useRouter}from'next/navigation';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import styles from'./purchase.module.css';
import {PurchaseLegalNotice} from './purchase-legal-notice';
export function LegacyStripeGateway({locale,clientSecret,orderId}:{locale:Locale;clientSecret:string;orderId:string}){
 const root=useRef<HTMLDivElement>(null),router=useRouter(),[loading,setLoading]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),es=locale==='es';
 useEffect(()=>{let disposed=false,checkout:StripeEmbeddedCheckout|undefined;setLoading(true);setError(false);
  const timer=setTimeout(()=>{if(!disposed)setError(true);},25000);
  void(async()=>{try{
   const key=process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY||'';if(!key.startsWith('pk_test_'))throw Error('Stripe test key required');
   const stripe=await loadStripe(key);if(!stripe||disposed)return;
   const instance=await stripe.createEmbeddedCheckoutPage({clientSecret,onComplete:()=>{if(!disposed)router.push(`${href(locale,'confirmation')}?id=${orderId}`);}});checkout=instance;
   if(disposed){instance.destroy();return;}if(!root.current)throw Error('Missing gateway container');instance.mount(root.current);setError(false);setLoading(false);clearTimeout(timer);
  }catch{if(!disposed){setError(true);setLoading(false);clearTimeout(timer);}}})();
  return()=>{disposed=true;clearTimeout(timer);checkout?.destroy();};
 },[clientSecret,orderId,locale,router,attempt]);
 return <div className={styles.gateway} data-stripe-gateway>
  <PurchaseLegalNotice locale={locale}/>
  {loading&&!error&&<p role="status">{es?'Cargando la pasarela segura…':'Loading secure checkout…'}</p>}
  {error&&<div role="alert"><p>{es?'No pudimos cargar el formulario de Stripe. Comprueba tu conexión y vuelve a intentarlo. Tu pedido se conserva.':'We could not load the Stripe form. Check your connection and try again. Your order is saved.'}</p><button type="button" className={`brand-cta ${styles.primary}`} onClick={()=>setAttempt(n=>n+1)}>{es?'Reintentar carga':'Retry loading'}</button></div>}
  <div ref={root}/>
 </div>;
}
