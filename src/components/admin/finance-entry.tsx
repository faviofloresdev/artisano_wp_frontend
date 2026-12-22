'use client';
import type{ReactNode}from'react';
import{Button}from'@/components/ui/button';
import{paymentMethods}from'./order-payment';

export function FinanceEntry({locale,values,source='web-order',onBack,refresh}:{refresh?:ReactNode;locale:'es'|'en';source?:string;values:Record<string,any>;onBack:()=>void}){
 const manual=source==='assisted-order',es=locale==='es',money=(n:unknown)=>typeof n==='number'?new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(n/100):'—';
 return <article className="finance-receipt" data-finance-receipt>
  <header><div><span className="workspace-badge workspace-badge--active">{es?'Ingreso automático':'Automatic income'}</span><h2>{values.name}</h2><p>{manual?(es?'Venta manual pagada':'Paid manual sale'):(es?'Compra web pagada':'Paid online purchase')}</p></div><Button type="button" variant="outline" onClick={onBack}>{es?'Volver al listado':'Back to list'}</Button>{refresh}</header>
  <div className="finance-receipt-total"><span>{es?'Total cobrado':'Total collected'}</span><strong>{money(values.amountMinor)}</strong><small>USD</small></div>
  <div className="finance-receipt-grid"><section><h3>{es?'Origen del ingreso':'Income source'}</h3><dl><div><dt>{es?'Pedido':'Order'}</dt><dd>{values.reference||'—'}</dd></div><div><dt>{es?'Fecha del pago':'Payment date'}</dt><dd>{values.date?new Intl.DateTimeFormat(es?'es-US':'en-US',{dateStyle:'long'}).format(new Date(values.date+'T12:00:00')):'—'}</dd></div><div><dt>{es?'Canal':'Channel'}</dt><dd>{manual?({admin:es?'Administración':'Admin',whatsapp:'WhatsApp',instagram:'Instagram',other:es?'Otro':'Other'} as Record<string,string>)[values.channel]||values.channel:(es?'Tienda web':'Online store')}</dd></div>{manual&&<><div><dt>{es?'Método de pago':'Payment method'}</dt><dd>{paymentMethods[values.paymentMethod as keyof typeof paymentMethods]?.[es?0:1]||values.paymentMethod}</dd></div>{values.paymentReference&&<div><dt>{es?'Referencia del pago':'Payment reference'}</dt><dd>{values.paymentReference}</dd></div>}<div><dt>{es?'Registrado por':'Recorded by'}</dt><dd>{values.receivedByName}</dd></div></>}</dl></section>
  <section><h3>{es?'Desglose del cobro':'Payment breakdown'}</h3><dl>{[['subtotalMinor',es?'Productos':'Products'],['shippingMinor',es?'Envío':'Shipping'],['taxMinor',es?'Impuestos':'Tax'],['amountMinor',es?'Total cobrado':'Total collected']].map(([field,label])=><div key={field}><dt>{label}</dt><dd>{money(values[field])}</dd></div>)}</dl></section></div>
  <p className="finance-source-note">{es?'Este ingreso se obtiene del pedido pagado y conserva sus importes originales. Los gastos se registran por separado.':'This income comes from the paid order and preserves its original amounts. Expenses are recorded separately.'}</p>
 </article>;
}
