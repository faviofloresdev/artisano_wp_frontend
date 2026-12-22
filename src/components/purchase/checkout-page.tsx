'use client';
import{PhoneInput}from'./phone-input';
import{OrderSummary}from'./order-summary';
import{StripePayment}from'./stripe-payment';
import{useRef,useState,type FormEvent}from'react';
import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import{type Quote}from'@/lib/purchase-types';
import{useCart}from'./cart-provider';
import{purchaseError}from'./purchase-copy';
import{usStates}from'@/lib/us-states';
import styles from'./purchase.module.css';
import{AddressAutocomplete}from'./address-autocomplete';
import type{DeliveryAddress}from'@/lib/google-address';
export function CheckoutPage({locale,testMode=false,mapsKey=''}:{locale:Locale;testMode?:boolean;mapsKey?:string}){
 const es=locale==='es',state=useCart(),[quote,setQuote]=useState<Quote|null>(null),[error,setError]=useState<string|null>(null),[busy,setBusy]=useState(false);
 const form=useRef<HTMLFormElement>(null),[payBusy,setPayBusy]=useState(false);
 const current=quote?.cartVersion===state.cart.version?quote:null;
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError(null);setQuote(null);const data=new FormData(e.currentTarget);
  try{const r=await fetch(`/api/purchase/checkout/quote?locale=${locale}`,{method:'POST',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},body:JSON.stringify({version:state.cart.version,address:{country:'US',state:data.get('state'),postalCode:data.get('postalCode'),...(testMode?Object.fromEntries(['name','email','phone','street','line2','city'].map(key=>[key,data.get(key)||''])):{})}})}),b=await r.json();if(!r.ok){if(r.status===409)await state.refresh();throw Error(b.error?.code||'PURCHASE_UNAVAILABLE');}setQuote(b.data);}catch(e){setError(e instanceof Error?e.message:'PURCHASE_UNAVAILABLE');}finally{setBusy(false);}
 }
 function applyAddress(address:DeliveryAddress){for(const key of ['street','line2','city','state','postalCode'] as const){const input=form.current?.elements.namedItem(key);if(input instanceof HTMLInputElement||input instanceof HTMLSelectElement)input.value=address[key];}setQuote(null);setError(null);const apartment=form.current?.elements.namedItem('line2');if(apartment instanceof HTMLInputElement)apartment.focus({preventScroll:true});}
 return <section className={`site-container section-pad ${styles.page}`}>
  <nav className={styles.steps} aria-label={es?'Proceso de compra':'Purchase steps'}><Link href={href(locale,'cart')}>1. {es?'Carrito':'Cart'}</Link><span aria-current={!state.cart.activePayment&&!current?.canPay?'step':undefined}>2. {es?'Entrega':'Delivery'}</span><span aria-current={state.cart.activePayment||current?.canPay?'step':undefined}>3. {es?'Pago':'Payment'}</span></nav>
  <div className={styles.heading}><h1>{es?'Finaliza tu compra':'Complete your purchase'}</h1><Link href={href(locale,'cart')}>{es?'Volver al carrito':'Back to cart'}</Link></div>
  {state.loading?<p role="status">{es?'Cargando…':'Loading…'}</p>:state.cart.activePayment?<div className={styles.layout}><StripePayment locale={locale} orderId={state.cart.activePayment.id} onCancelled={()=>setQuote(null)}/><aside className={styles.summary}><OrderSummary cart={state.cart} quote={current} locale={locale}/></aside></div>:!state.cart.ready?<div className={styles.empty}><h2>{es?'Primero revisa tu carrito.':'Review your cart first.'}</h2><p>{es?'Añade productos disponibles antes de continuar.':'Add available items before continuing.'}</p><Link href={href(locale,'cart')} className={`brand-cta ${styles.primary}`}>{es?'Ver carrito':'View cart'}</Link></div>:<div className={styles.layout}>
   <div className={styles.paymentColumn}><form ref={form} className={styles.delivery} onSubmit={submit} onChange={()=>{setQuote(null);setError(null);}}><h2>{es?'Datos de entrega':'Delivery details'}</h2><p>{es?'Ingresa tus datos y dirección para calcular el envío y los impuestos. Entregamos en Florida.':'Enter your details and address to calculate shipping and tax. We deliver within Florida.'}</p><fieldset disabled={payBusy||busy} className={styles.addressFields}><AddressAutocomplete locale={locale} browserKey={mapsKey} disabled={payBusy||busy} onAddress={applyAddress} onEditing={()=>{setQuote(null);setError(null);}}/><div className={styles.fields}>
    {<><label>{es?'Nombre completo':'Full name'}<input name="name" autoComplete="shipping name" maxLength={200} required/></label><label>{es?'Correo electrónico':'Email'}<input type="email" name="email" autoComplete="email" maxLength={200} required/></label><label>{es?'Teléfono':'Phone'}<PhoneInput locale={locale}/></label><label>{es?'Dirección':'Street address'}<input name="street" autoComplete="shipping address-line1" maxLength={200} required/></label><label>{es?'Apartamento (opcional)':'Apartment (optional)'}<input name="line2" autoComplete="shipping address-line2" maxLength={120}/></label><label>{es?'Ciudad':'City'}<input name="city" autoComplete="shipping address-level2" maxLength={200} required/></label></>}
    <label>{es?'País':'Country'}<input value={es?'Estados Unidos':'United States'} readOnly/></label><label>{es?'Estado':'State'}<select name="state" autoComplete="shipping address-level1" defaultValue="FL" required>{usStates.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label><label>{es?'Código postal':'ZIP code'}<input name="postalCode" autoComplete="shipping postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required/></label>
   </div><button className={`brand-cta ${styles.primary}`} disabled={busy||state.busy||payBusy||!!current?.canPay}>{busy?(es?'Calculando tu pedido…':'Calculating your order…'):(es?'Continuar al pago':'Continue to payment')}</button></fieldset>
   {error&&<p role="alert" className={styles.error}>{purchaseError(error,locale)}{['SHIPPING_NOT_CONFIGURED','CARRIER_RATES_NOT_CONFIGURED','TAX_NOT_CONFIGURED','SHIPPING_OR_TAX_NOT_CONFIGURED','SHIPPING_PACKAGE_NOT_CONFIGURED','CARRIER_RATE_UNAVAILABLE','CARRIER_UNAVAILABLE'].includes(error)&&<> <Link href={href(locale,'contact')}>{es?'Contactar con ARTISANO':'Contact ARTISANO'}</Link></>}</p>}
   {current&&!current.canPay&&<div className={styles.notice} role="status"><h3>{es?'Compra en línea próximamente':'Online ordering is coming soon'}</h3><p>{es?'Estamos preparando las entregas y el pago en línea. Tu carrito se conserva para que puedas volver cuando estén disponibles.':'We are preparing delivery and online payments. Your cart is saved so you can return when they become available.'}</p></div>}
   </form>{current?.provider==='stripe'&&current.canPay&&<StripePayment key={current.id} locale={locale} quoteId={current.id} canPay={current.canPay} autoStart onBusyChange={setPayBusy}/>}</div>
   <aside className={styles.summary}><OrderSummary cart={state.cart} quote={current} locale={locale}/>
   {current?.canPay&&current.provider!=='stripe'&&<p role="status" className={styles.notice}>{es?'El pago no está disponible en este momento. Inténtalo más tarde.':'Payment is currently unavailable. Please try again later.'}</p>}</aside>
  </div>}
 </section>;
}
