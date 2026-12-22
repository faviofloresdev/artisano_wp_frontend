'use client';
import{useEffect,useRef,useState}from'react';
import{StripeGateway}from'./stripe-gateway';
import{LegacyStripeGateway}from'./legacy-stripe-gateway';
import{useRouter}from'next/navigation';
import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import{useCart}from'./cart-provider';
import{purchaseError}from'./purchase-copy';
import styles from'./purchase.module.css';
export function StripePayment({locale,quoteId,orderId,canPay=true,autoStart=false,onBusyChange,onCancelled}:{autoStart?:boolean;onCancelled?:()=>void;onBusyChange?:(busy:boolean)=>void;locale:Locale;quoteId?:string;orderId?:string;canPay?:boolean}){
 const es=locale==='es',cart=useCart(),router=useRouter(),lock=useRef(false),command=useRef<string|null>(null),[busy,setBusy]=useState(false),[gatewayBusy,setGatewayBusy]=useState(false),[error,setError]=useState('');
 const[gateway,setGateway]=useState<{clientSecret:string;id:string;ui:'elements'|'embedded'}|null>(null),automatic=useRef<string|null>(null);
 useEffect(()=>{const target=orderId||autoStart&&quoteId;if(target&&canPay&&automatic.current!==target){automatic.current=target;void execute();}},[orderId,quoteId,autoStart,canPay]);
 useEffect(()=>{onBusyChange?.(busy||gatewayBusy);return()=>onBusyChange?.(false);},[busy,gatewayBusy,onBusyChange]);
 async function execute(cancel=false){
  if(lock.current||gatewayBusy||!canPay)return;lock.current=true;setBusy(true);setError('');command.current??=crypto.randomUUID();
  try{
   const path=orderId?`checkout/stripe/${orderId}/${cancel?'cancel':'resume'}`:'checkout/stripe';
   const r=await fetch(`/api/purchase/${path}?locale=${locale}`,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':command.current},body:JSON.stringify(orderId?{}:{quoteId}),signal:AbortSignal.timeout(12000)}),b=await r.json();
   if(!r.ok)throw Error(b.error?.code||'STRIPE_UNAVAILABLE');
   if(b.data.state==='paid'){await cart.refresh();router.push(`${href(locale,'confirmation')}?id=${b.data.id}`);return;}
   if(b.data.state==='cancelled'){onCancelled?.();await cart.refresh();return;}
   if(b.data.state==='review')throw Error('PAYMENT_REVIEW');
   if(['elements','embedded'].includes(b.data.ui)&&b.data.clientSecret){if(!orderId){await cart.refresh();return;}setGateway({clientSecret:b.data.clientSecret,id:b.data.id,ui:b.data.ui});return;}
   if(b.data.url){const url=new URL(b.data.url);if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw Error('STRIPE_UNAVAILABLE');window.location.assign(url.href);return;}
   throw Error('STRIPE_UNAVAILABLE');
  }catch(e){setError(e instanceof Error?e.message:'STRIPE_UNAVAILABLE');await cart.refresh();}finally{lock.current=false;setBusy(false);}
 }
 return <div className={styles.paymentBlock} data-stripe-payment>
  <h2>{es?'Pago seguro con Stripe':'Secure payment with Stripe'}</h2><p>{es?'Completa tu compra en el formulario seguro de Stripe.':'Complete your purchase using Stripe’s secure payment form.'}</p>
  {orderId&&error&&<p>{es?'Tienes un pago en curso. Puedes continuarlo o cancelarlo para recuperar tu carrito. Si ya pagaste, comprobaremos su estado antes de continuar.':'A payment is in progress. Resume it or cancel to return to your cart. If you already paid, we will check its status first.'}</p>}
  {!gateway&&(autoStart||orderId)&&!error&&<p role="status" className={styles.paymentLoading}>{es?'Preparando el formulario seguro…':'Preparing your secure payment form…'}</p>}
  {!gateway&&(!(autoStart||orderId)||!!error)&&<button type="button" className={`brand-cta ${styles.primary}`} disabled={busy||!canPay} onClick={()=>void execute()}>{busy?(es?'Comprobando…':'Checking…'):orderId?(es?'Continuar o comprobar pago':'Resume or check payment'):autoStart?(es?'Reintentar pago':'Retry payment'):(es?'Pagar con Stripe':'Pay with Stripe')}</button>}
  {gateway&&(gateway.ui==='embedded'?<LegacyStripeGateway locale={locale} clientSecret={gateway.clientSecret} orderId={gateway.id}/>:<StripeGateway locale={locale} clientSecret={gateway.clientSecret} orderId={gateway.id} onBusyChange={setGatewayBusy}/>)}
  {orderId&&<button type="button" data-cancel-payment className={styles.remove} disabled={busy||gatewayBusy} onClick={()=>void execute(true)}>{es?'Cancelar pago pendiente':'Cancel pending payment'}</button>}
  {error&&<p role="alert" className={styles.error}>{error==='PAYMENT_REVIEW'?(es?'Este pago necesita revisión. No vuelvas a pagar; contacta con ARTISANO.':'This payment needs review. Do not pay again; contact ARTISANO.'):purchaseError(error,locale)}</p>}
  <p><Link href={href(locale,'contact')}>{es?'¿Necesitas ayuda?':'Need help?'}</Link></p>
 </div>;
}
