import type {Cart,Quote} from '@/lib/purchase-types';
import {money} from '@/lib/purchase-types';
import type {Locale} from '@/lib/i18n';
import styles from './purchase.module.css';

export function OrderSummary({cart,quote,locale}:{cart:Cart;quote:Quote|null;locale:Locale}){
 const es=locale==='es';
 return <><h2>{es?'Tu pedido':'Your order'}</h2>
  <ul className={styles.orderLines}>{cart.lines.map(line=><li key={line.variantId}><span className={styles.orderProduct}>{line.image&&<img src={line.image} alt="" width={56} height={64} loading="lazy"/>}<span>{line.name} × {line.quantity}</span></span><strong>{line.lineTotalMinor!==null?money(line.lineTotalMinor,locale):'—'}</strong></li>)}</ul>
  <dl><div><dt>Subtotal</dt><dd>{cart.subtotalMinor!==null?money(cart.subtotalMinor,locale):'—'}</dd></div>
   {quote?.shippingMinor!=null&&<div><dt>{es?'Envío':'Shipping'}</dt><dd>{money(quote.shippingMinor,locale)}</dd></div>}
   {quote?.taxMinor!=null&&<div><dt>{es?'Impuestos':'Tax'}</dt><dd>{money(quote.taxMinor,locale)}</dd></div>}
   {quote?.totalMinor!=null&&<div className={styles.total}><dt>Total USD</dt><dd>{money(quote.totalMinor,locale)}</dd></div>}
  </dl>
  {quote?.totalMinor==null&&<p className={styles.note}>{es?'Envío e impuestos se calculan con tu dirección de entrega.':'Shipping and tax are calculated using your delivery address.'}</p>}
 </>;
}
