'use client';
import{useState}from'react';
import Link from'next/link';
import { createPortal } from 'react-dom';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import{money,type Offer}from'@/lib/purchase-types';
import{useCart}from'./cart-provider';
import{purchaseError}from'./purchase-copy';
import styles from'./purchase.module.css';
import{useProductPresentation}from'../catalog/product-presentation';
export function PurchaseBox({offers,locale}:{offers:Offer[];locale:Locale}){
 const es=locale==='es',state=useCart(),[quantity,setQuantity]=useState(1),[fallback,setFallback]=useState(offers.find(o=>o.available)?.variantId||offers[0]?.variantId||''),[added,setAdded]=useState(false),presentation=useProductPresentation();
 const selected=presentation?.selected??fallback,setSelected=presentation?.setSelected??setFallback;
 const offer=offers.find(o=>o.variantId===selected),existing=state.cart.lines.find(l=>l.variantId===selected)?.quantity||0;
 const available=!!offer?.available;
 return <div className={styles.buyBox} data-purchase-box>
  {!!offers.length&&<fieldset className={styles.presentationField} data-presentations><legend>{es?'Elige tu presentación':'Choose your size'}</legend><div className={styles.presentationOptions}>{offers.map(o=><label key={o.variantId} className={`${styles.presentationOption} ${selected===o.variantId?styles.presentationSelected:''}`}><input type="radio" name="product-presentation" value={o.variantId} checked={selected===o.variantId} onChange={()=>{setSelected(o.variantId);setQuantity(1);setAdded(false);}}/><span>{o.label||o.sku||`${o.units} ${es?'unidades':'pieces'}`}</span><small>{o.unitPriceMinor!=null?money(o.unitPriceMinor,locale):'—'}{o.reason==='OUT_OF_STOCK'?` · ${es?'Agotado':'Sold out'}`:''}</small></label>)}</div></fieldset>}
  {offer?.unitPriceMinor!=null&&<p className={styles.price}>{money(offer.unitPriceMinor,locale)} <span>USD / {es?'empaque':'pack'}</span></p>}
  {!available&&<p className={styles.availability}>{offer?.reason==='OUT_OF_STOCK'?(es?'Agotado por el momento.':'Currently sold out.'):(es?'Las compras en línea estarán disponibles pronto.':'Online ordering is coming soon.')}</p>}
  <div className={styles.buyActions}>
   <div className={styles.quantity} aria-label={es?'Cantidad de empaques':'Number of packs'}><button type="button" disabled={!available||quantity<=1||state.busy} onClick={()=>{setQuantity(n=>n-1);setAdded(false);}} aria-label={es?'Reducir cantidad':'Decrease quantity'}>−</button><output aria-live="polite">{quantity}</output><button type="button" disabled={!available||quantity>=99||state.busy} onClick={()=>{setQuantity(n=>n+1);setAdded(false);}} aria-label={es?'Aumentar cantidad':'Increase quantity'}>+</button></div>
   <button type="button" className={`brand-cta ${styles.primary}`} disabled={!available||state.loading||state.busy||quantity+existing>99} onClick={async()=>{setAdded(false);if(await state.setQuantity(selected,existing+quantity))setAdded(true);}}>{state.busy?(es?'Agregando…':'Adding…'):(es?'Añadir al carrito':'Add to cart')}</button>
  </div>
  {added && createPortal(<div className={styles.cartAdded} data-cart-added>
   <svg className={styles.cartAddedIcon} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
   <div className={styles.cartAddedContent}>
    <p role="status" aria-live="polite" aria-atomic="true">{es?'Producto añadido al carrito':'Product added to cart'}</p>
    <Link href={href(locale,'cart')}>{es?'Ver carrito':'View cart'} <span aria-hidden="true">→</span></Link>
   </div>
   <button type="button" className={styles.cartAddedClose} aria-label={es?'Cerrar notificación':'Dismiss notification'} onClick={()=>setAdded(false)}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
  </div>, document.body)}
  {state.error&&<div className={styles.error} role="alert"><p>{purchaseError(state.error,locale)}</p><button type="button" disabled={state.busy} onClick={async()=>{setAdded(false);if(await state.retry())setAdded(true);}}>{es?'Reintentar':'Retry'}</button></div>}
 </div>;
}
