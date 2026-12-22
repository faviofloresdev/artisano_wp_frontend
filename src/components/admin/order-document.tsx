'use client';
import type {OrderArchive} from './order-board';
import { useEffect, useState, type ReactNode } from 'react';
import type { OrderEmail } from './order-emails';
import { fulfillmentLabels, type Fulfillment } from './order-fulfillment';
import styles from './order-document.module.css';
import type{PaymentReceipt}from'./order-payment';

export type SalesOrder = {
 id:string;archive?:OrderArchive;orderLocale:'es'|'en';source?:'assisted'|'web';channel:string;state:string;
 customer:{name:string;email:string};
 address:{name:string;email:string;phone:string;street:string;line2:string;city:string;state:string;postalCode:string;country:string};
 lines:{variantId:string;name:string;sku?:string;image?:string|null;units?:number;quantity:number;unitPriceMinor:number;lineTotalMinor:number}[];
 subtotalMinor:number;shippingMinor:number;taxMinor:number;totalMinor:number;
 createdAt:string;paidAt?:string|null;payment?:PaymentReceipt|null;createdBy:string|null;createdByName?:string;
 fulfillment?:Fulfillment;emails?:OrderEmail[];emailsEnabled?:boolean;
 history:{action:string;actorId:string|null;createdAt:string;data?:{actorName?:string;note?:string;to?:keyof typeof fulfillmentLabels.es;trackingNumber?:string;restocked?:boolean}}[];
};

export function OrderDocument({order,locale,actions,fulfillment,notifications,payment:paymentPanel,onBack}:{order:SalesOrder;onBack:()=>void;locale:'es'|'en';actions?:ReactNode;fulfillment?:ReactNode;notifications?:ReactNode;payment?:ReactNode}){
 const es=locale==='es';
 const [tab,setTab]=useState<'details'|'tracking'|'activity'>('details');
 useEffect(()=>setTab('details'),[order.id]);
 const money=(amount:number)=>Number.isFinite(amount)?new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(amount/100):'—';
 const date=(value?:string|null)=>value&&Number.isFinite(new Date(value).getTime())?new Intl.DateTimeFormat(es?'es-US':'en-US',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'—';
 const web=order.source==='web';
 const origin=web?(es?'Tienda web':'Online store'):({admin:es?'Administración':'Admin',whatsapp:'WhatsApp',instagram:'Instagram',other:es?'Otro canal':'Other channel'}[order.channel]||order.channel);
 const payment=({paid:es?'Pagado':'Paid',pending:es?'Pendiente':'Pending',creating:es?'En proceso':'Processing',review:es?'Requiere revisión':'Needs review',cancelled:es?'Cancelado':'Cancelled',test_confirmed:es?'Registrado':'Recorded'} as Record<string,string>)[order.state]||order.state;
 const creator=web?order.customer.name:order.createdByName||order.createdBy||'—';
 const eventTitle=(event:SalesOrder['history'][number])=>event.data?.to?fulfillmentLabels[locale][event.data.to]:({
  'web.created':es?'Pedido creado en la tienda':'Order created in store',
  'payment.paid':es?'Pago confirmado por Stripe':'Payment confirmed by Stripe',
  'payment.recorded':es?'Pago recibido registrado':'Received payment recorded',
  'sale.created':es?'Venta registrada':'Sale recorded',
  'shipping.label_created':es?'Etiqueta de envío disponible':'Shipping label available',
  'sale.confirmed':es?'Venta confirmada':'Sale confirmed',
  'order.archived':es?'Pedido archivado':'Order archived',
  'order.restored':es?'Pedido restaurado':'Order restored',
  'sale.test_confirmed':es?'Venta registrada':'Sale recorded',
 } as Record<string,string>)[event.action]||event.action;
 return <article className={styles.document} data-sale-receipt aria-labelledby="order-document-title">
  <button type="button" className={styles.back} onClick={onBack}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6M8 12h13"/></svg>{es?'Volver a pedidos':'Back to orders'}</button>
  <header className={styles.header}>
   <div><p className={styles.eyebrow}>{es?'Orden de compra':'Purchase order'}</p><h2 id="order-document-title">{es?'Pedido':'Order'} #{order.id.slice(0,8).toUpperCase()}</h2><p className={styles.reference}>{es?'Referencia completa':'Full reference'}: {order.id}</p></div>
   <div className={styles.headerActions}>{order.archive?.archived&&<span className={styles.badge}>{es?'Archivado':'Archived'}</span>}<span className={styles.badge} data-payment={order.state}>{payment}</span>{order.fulfillment&&<span className={styles.deliveryBadge}>{fulfillmentLabels[locale][order.fulfillment.state]}</span>}{actions}</div>
  </header>
  <dl className={styles.metadata}>
   <div><dt>{es?'Fecha de creación':'Created'}</dt><dd><time dateTime={order.createdAt}>{date(order.createdAt)}</time></dd></div>
   <div><dt>{es?'Canal de origen':'Source channel'}</dt><dd>{origin}</dd></div>
   <div><dt>{web?(es?'Realizado por':'Placed by'):(es?'Registrado por':'Created by')}</dt><dd>{creator}</dd></div>
   <div><dt>{es?'Idioma del pedido':'Order language'}</dt><dd>{order.orderLocale==='es'?'Español':'English'}</dd></div>
  </dl>
  <div className={styles.tabs} role="tablist" aria-label={es?'Secciones de la orden':'Order sections'} onKeyDown={event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const values=['details','tracking','activity'] as const;
   const current=values.indexOf(tab),next=event.key==='Home'?0:event.key==='End'?2:(current+(event.key==='ArrowRight'?1:2))%3;
   setTab(values[next]);(event.currentTarget.querySelectorAll('button')[next] as HTMLButtonElement).focus({preventScroll:true});
  }}>{(['details','tracking','activity'] as const).map(value=><button key={value} type="button" role="tab" id={'order-tab-'+value} aria-controls={'order-panel-'+value} aria-selected={tab===value} tabIndex={tab===value?0:-1} onClick={()=>setTab(value)}>{({details:es?'Detalle del pedido':'Order details',tracking:es?'Seguimiento':'Delivery',activity:es?'Actividad y correos':'Activity and emails'})[value]}</button>)}</div>
  <div className={styles.body} role="tabpanel" id="order-panel-details" aria-labelledby="order-tab-details" hidden={tab!=='details'}>
   <div className={styles.main}>
    <div className={styles.contacts}>
     <section className={styles.card} data-order-customer><h3>{es?'Cliente':'Customer'}</h3><p className={styles.name}>{order.customer.name}</p><a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>{order.address.phone&&<a href={`tel:${order.address.phone.replace(/[^+\d]/g,'')}`}>{order.address.phone}</a>}</section>
     <section className={styles.card} data-order-address><h3>{es?'Dirección de entrega':'Delivery address'}</h3><address><strong>{order.address.name||order.customer.name}</strong><span>{order.address.street}</span>{order.address.line2&&<span>{order.address.line2}</span>}<span>{order.address.city}, {order.address.state} {order.address.postalCode}</span><span>{order.address.country==='US'?(es?'Estados Unidos':'United States'):order.address.country}</span></address></section>
    </div>
    <section className={styles.card} data-order-products>
     <div className={styles.sectionHeading}><h3>{es?'Productos pedidos':'Ordered products'}</h3><span>{order.lines.reduce((n,line)=>n+line.quantity,0)} {es?'empaques':'packs'}</span></div>
     <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={es?'Detalle de productos pedidos':'Ordered product details'}><table className={styles.products}>
      <thead><tr><th scope="col">{es?'Producto':'Product'}</th><th scope="col">{es?'Precio unitario':'Unit price'}</th><th scope="col">{es?'Cantidad':'Quantity'}</th><th scope="col">{es?'Importe':'Amount'}</th></tr></thead>
      <tbody>{order.lines.map(line=><tr key={line.variantId}><th scope="row"><div className={styles.product}><div>{line.image?<img src={line.image} alt="" width="44" height="52"/>:<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>}</div><span><strong>{line.name}</strong>{line.sku&&<small>SKU: {line.sku}</small>}{line.units&&<small>{line.units} {es?'unidades por empaque':'pieces per pack'}</small>}</span></div></th><td data-label={es?'Precio unitario':'Unit price'}>{money(line.unitPriceMinor)}</td><td data-label={es?'Cantidad':'Quantity'}>{line.quantity}</td><td data-label={es?'Importe':'Amount'}>{money(line.lineTotalMinor)}</td></tr>)}</tbody>
     </table></div>
    </section>
   </div>
   <aside className={styles.sidebar} aria-label={es?'Resumen financiero y pago':'Financial summary and payment'}>
    <section className={styles.card} data-order-totals><h3>{es?'Resumen de la orden':'Order summary'}</h3><dl className={styles.totals}><div><dt>Subtotal</dt><dd>{money(order.subtotalMinor)}</dd></div><div><dt>{es?'Envío':'Shipping'}</dt><dd>{money(order.shippingMinor)}</dd></div><div><dt>{es?'Impuestos':'Tax'}</dt><dd>{money(order.taxMinor)}</dd></div><div className={styles.total}><dt>Total <span>USD</span></dt><dd>{money(order.totalMinor)}</dd></div></dl></section>
    <section className={styles.card} data-order-payment><h3>{es?'Información del pago':'Payment information'}</h3><dl className={styles.payment}><div><dt>{es?'Estado':'Status'}</dt><dd><span className={styles.badge} data-payment={order.state}>{payment}</span></dd></div><div><dt>{es?'Procesamiento':'Processing'}</dt><dd>{web?'Stripe':(es?'Registro manual':'Manual entry')}</dd></div>{order.paidAt&&<div><dt>{es?'Fecha del pago':'Payment date'}</dt><dd><time dateTime={order.paidAt}>{date(order.paidAt)}</time></dd></div>}</dl></section>
   {paymentPanel}</aside>
  </div>
  <div className={styles.trackingPanel} role="tabpanel" id="order-panel-tracking" aria-labelledby="order-tab-tracking" hidden={tab!=='tracking'}>{fulfillment?<div className={styles.fulfillment}>{fulfillment}</div>:<p>{es?'El seguimiento estará disponible cuando se confirme el pago.':'Delivery tracking will be available after payment is confirmed.'}</p>}</div>
  <div className={styles.activityPanel} role="tabpanel" id="order-panel-activity" aria-labelledby="order-tab-activity" hidden={tab!=='activity'}>
  <section className={styles.history}><h3>{es?'Historial de la orden':'Order history'} <span>{order.history.length}</span></h3><ol>{order.history.map((event,i)=><li key={i}><div><strong>{eventTitle(event)}</strong><time dateTime={event.createdAt}>{date(event.createdAt)}</time></div><p>{event.data?.actorName||(event.actorId?event.actorId:(web?(es?'Tienda web':'Online store'):creator))}</p>{event.data?.note&&<p>{event.data.note}</p>}{typeof event.data?.restocked==='boolean'&&<p>{event.data.restocked?(es?'Stock reintegrado':'Stock returned'):(es?'Sin reintegro de stock':'Stock not returned')}</p>}{event.data?.trackingNumber&&<p>{es?'Seguimiento':'Tracking'}: {event.data.trackingNumber}</p>}</li>)}</ol></section>{notifications&&<div className={`${styles.card} ${styles.notifications}`}>{notifications}</div>}</div>
 </article>;
}
