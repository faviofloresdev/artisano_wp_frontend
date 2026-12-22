'use client';
import Link from'next/link';
import type{Locale}from'@/lib/i18n';
import{href}from'@/lib/routes';
import{money}from'@/lib/purchase-types';
import{useCart}from'./cart-provider';
import{purchaseError}from'./purchase-copy';
import styles from'./purchase.module.css';
export function CartPage({locale}:{locale:Locale}){
 const es=locale==='es',state=useCart(),cart=state.cart;
 return <section className={`site-container section-pad ${styles.page} ${styles.cartPage}`} data-cart-page>
  {!!cart.lines.length&&<nav className={styles.steps} aria-label={es?'Proceso de compra':'Purchase steps'}><span aria-current="step">1. {es?'Carrito':'Cart'}</span><span>2. {es?'Entrega y pago':'Delivery & payment'}</span></nav>}
  <div className={styles.heading}><h1>{es?'Tu carrito':'Your cart'}</h1>{cart.lines.length?<Link href={href(locale,'shop')}>{es?'Seguir comprando':'Continue shopping'} →</Link>:!state.loading&&!state.error&&<span className={styles.cartCount}>0 {es?'productos':'products'}</span>}</div>
  {state.loading?<p role="status">{es?'Cargando tu carrito…':'Loading your cart…'}</p>:<>
  {state.error&&<div className={styles.error} role="alert"><p>{purchaseError(state.error,locale)}</p><button disabled={state.busy} onClick={()=>void state.retry()}>{es?'Reintentar':'Retry'}</button></div>}
  {!cart.lines.length?<div className={styles.cartEmpty} data-cart-empty><div className={styles.emptyIcon} aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 7V6a3 3 0 0 1 6 0v1M9 11a3 3 0 0 0 6 0"/></svg></div><h2>{es?'Aquí empieza algo rico.':'Something delicious starts here.'}</h2><p>{es?'Tu carrito está vacío.':'Your cart is empty.'}<br/>{es?'Explora nuestras arepas y empanadas y elige tus favoritos.':'Explore our arepas and empanadas and choose your favorites.'}</p><Link href={href(locale,'shop')} className={`brand-cta ${styles.primary}`}>{es?'Explorar productos':'Explore products'}<span aria-hidden="true">→</span></Link></div>:<div className={styles.layout}>
   <div className={styles.lines}>{cart.lines.map(line=><article key={line.variantId} className={styles.line} data-cart-line>
    {line.image&&<img src={line.image} alt={line.name} width="112" height="132"/>}
    <div className={styles.lineInfo}><h2>{line.slug?<Link href={href(locale,'shop',line.slug)}>{line.name}</Link>:line.name}</h2><p>{line.unitPriceMinor!==null?`${money(line.unitPriceMinor,locale)} USD / ${es?'empaque':'pack'}`:(es?'Precio por confirmar':'Price awaiting confirmation')}</p>
     {!line.available&&<p className={styles.unavailable}>{es?'Esta cantidad no está disponible. Reduce la cantidad o retira el producto.':'This quantity is unavailable. Reduce the quantity or remove the item.'}</p>}
     <div className={styles.lineActions}><div className={styles.quantity}><button disabled={state.busy||line.quantity<=1} aria-label={`${es?'Reducir cantidad de':'Decrease quantity of'} ${line.name}`} onClick={()=>void state.setQuantity(line.variantId,line.quantity-1)}>−</button><output>{line.quantity}</output><button disabled={state.busy||line.quantity>=99} aria-label={`${es?'Aumentar cantidad de':'Increase quantity of'} ${line.name}`} onClick={()=>void state.setQuantity(line.variantId,line.quantity+1)}>+</button></div><button className={styles.remove} disabled={state.busy} onClick={()=>void state.setQuantity(line.variantId,0)}>{es?'Eliminar':'Remove'}</button></div>
    </div><strong className={styles.lineTotal}>{line.lineTotalMinor!==null?money(line.lineTotalMinor,locale):'—'}</strong>
   </article>)}</div>
   <aside className={styles.summary} aria-label={es?'Resumen del carrito':'Cart summary'}><h2>{es?'Resumen':'Summary'}</h2><dl><div><dt>{es?'Productos':'Items'} ({cart.quantity})</dt><dd>{cart.subtotalMinor!==null?money(cart.subtotalMinor,locale):'—'}</dd></div></dl><p className={styles.note}>{es?'Importes en USD. El envío y los impuestos se calcularán al revisar tu dirección. El carrito no reserva disponibilidad; la revisaremos antes del pago.':'Amounts in USD. Shipping and tax will be calculated after checking your address. Your cart does not reserve stock; availability will be checked before payment.'}</p>
    {cart.activePayment?<Link href={href(locale,'checkout')} className={`brand-cta ${styles.primary}`}>{es?'Revisar pago pendiente':'Review pending payment'}</Link>:cart.ready?<Link href={href(locale,'checkout')} className={`brand-cta ${styles.primary}`}>{es?'Continuar con la compra':'Continue to checkout'} →</Link>:<button className={`brand-cta ${styles.primary}`} disabled>{es?'Revisa tus productos':'Review your items'}</button>}
   </aside>
  </div>}
  </>}
 </section>;
}
