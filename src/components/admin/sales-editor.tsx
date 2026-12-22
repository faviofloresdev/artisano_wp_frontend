'use client';
import{OrderLabels}from'./order-labels';
import{RefreshButton}from'./refresh-button';
import{notifyAdmin}from'./admin-alerts';
import{useCallback,useEffect,useRef,useState}from'react';
import {OrderArchiveDialog,type ArchiveCommand} from './order-archive-dialog';
import{OrderEmails}from'./order-emails';
import{OrderPayment}from'./order-payment';
import { OrderDocument, type SalesOrder } from './order-document';
import { OrderBoard, type OrderBoardRow } from './order-board';
import {OrderMoveDialog,type MoveResult} from './order-move-dialog';
import {validateSaleForm,type SaleIssue} from './sale-validation';
import{Button}from'@/components/ui/button';
import styles from'./sales-editor.module.css';
import{OrderFulfillment,type Transition}from'./order-fulfillment';
type Address={name:string;email:string;phone:string;street:string;line2:string;city:string;state:string;postalCode:string;country:string};
type Customer={id:string;name:string;email:string;address:Address};
type Offer={variantId:string;name:string;sku:string;units:number;unitPriceMinor:number;availableQuantity:number};
type Line={variantId:string;units?:number;quantity:number;name:string;unitPriceMinor:number;lineTotalMinor:number};
type Quote={id:string;expiresAt:string;channel:string;customer:{name:string;email:string};address:Address;lines:Line[];subtotalMinor:number;shippingMinor:number;taxMinor:number;totalMinor:number};
type Order=SalesOrder;
type Row=OrderBoardRow;
const empty:Address={name:'',email:'',phone:'',street:'',line2:'',city:'',state:'FL',postalCode:'',country:'US'};
class SaleError extends Error{constructor(public code:string,public status:number){super(code);}}
async function api(path:string,body?:unknown){const response=await fetch('/api/staff/sales/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(12000)});const result=await response.json();if(!response.ok)throw new SaleError(result.error?.code||'SALE_UNAVAILABLE',response.status);return result.data;}
export function SalesEditor({locale,orderLocales,transitionLocales,paymentLocales=[],canCreate,canTransition=false,trackingOnly=false,onDirtyChange,onSessionExpired}:{locale:'es'|'en';orderLocales?:string[];transitionLocales?:string[];paymentLocales?:string[];canCreate:boolean;canTransition?:boolean;trackingOnly?:boolean;onDirtyChange:(value:boolean)=>void;onSessionExpired:()=>void}){
 const es=locale==='es',[rows,setRows]=useState<Row[]>([]),[customers,setCustomers]=useState<Customer[]>([]),[offers,setOffers]=useState<Offer[]>([]),[editing,setEditing]=useState(false),[customerId,setCustomerId]=useState(''),[customer,setCustomer]=useState<Address>({...empty}),[channel,setChannel]=useState('admin'),[lines,setLines]=useState<{variantId:string;quantity:number}[]>([]),[quote,setQuote]=useState<Quote|null>(null),[order,setOrder]=useState<Order|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[ready,setReady]=useState(false);
 const[fieldIssues,setFieldIssues]=useState<SaleIssue[]>([]);
 const[archivedView,setArchivedView]=useState(false);
 const[archiveDialog,setArchiveDialog]=useState<{row:Row;open:boolean;unresolved:boolean}|null>(null);
 const[nextPages,setNextPages]=useState<Record<string,number>>({});
 const loadSequence=useRef(0);
 const[fulfillmentDirty,setProgressDirty]=useState(false),[paymentDirty,setPaymentDirty]=useState(false);
 const progressDirty=fulfillmentDirty||paymentDirty;
 const[cancellation,setCancellation]=useState<{open:boolean;unresolved:boolean}|null>(null);
 useEffect(()=>{if(error)notifyAdmin(error,'error');},[error]);
 const lock=useRef(false),command=useRef<{signature:string;id:string}|null>(null),confirmId=useRef<string|null>(null),notice=useRef<HTMLParagraphElement>(null);
 const money=(v:number)=>new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(v/100);
 const fail=useCallback((cause:unknown)=>{
  if(cause instanceof SaleError&&cause.status===401){onSessionExpired();return;}
  const code=cause instanceof SaleError?cause.code:'';
  if(['OUT_OF_STOCK','SALE_CHANGED','QUOTE_EXPIRED','KEY_REUSED'].includes(code)){setQuote(null);command.current=null;confirmId.current=null;}
  const messages:Record<string,[string,string]>={
   STAFF_RECENT_MFA_REQUIRED:['Para registrar el cobro, cierra sesión y verifica nuevamente tu acceso con el autenticador. Conservamos el pedido.','To record payment, sign out and verify your access again with your authenticator. The order is preserved.'],
   ORDER_ALREADY_PAID:['Este pedido ya tiene un pago registrado. Actualiza el estado del pago para consultar el recibo.','This order already has a recorded payment. Refresh payment status to view the receipt.'],
   ORDER_PAYMENT_BLOCKED:['No se puede registrar un pago en un pedido cancelado o archivado.','Payment cannot be recorded on a cancelled or archived order.'],
   ORDER_PAYMENT_VERSION_CONFLICT:['El estado del pago cambió. Actualiza el pedido antes de continuar.','Payment status changed. Refresh the order before continuing.'],
   INVALID_PAYMENT_REQUEST:['Revisa el método, la referencia obligatoria y la longitud de la nota del pago.','Check the payment method, required reference and note length.'],
   SHIPPING_NOT_CONFIGURED:['Falta asignar una regla de env\u00edo a una de las presentaciones. En Presentaciones y precios, revisa Configuraci\u00f3n de env\u00edo y publica el cambio.','A variant has no shipping rule assigned. In Variants and prices, review its shipping settings and publish the change.'],
   ORDER_LABELS_EXIST:['Este pedido tiene etiquetas emitidas o pendientes de confirmar. Revisa el envío con el transportista antes de cancelarlo.','This order has issued or unconfirmed labels. Review the shipment with the carrier before cancelling.'],
   ORDER_LABELS_NOT_READY:['Las etiquetas todavía no están listas. Revisa Etiquetas de envío antes de despachar.','Shipping labels are not ready. Review Shipping labels before dispatch.'],
   ORDER_TRACKING_MISMATCH:['La guía debe coincidir con la etiqueta generada.','Tracking must match the generated label.'],
   CARRIER_RATES_NOT_CONFIGURED:['Revisa la activación, credenciales, servicios permitidos y origen del transportista en el backend. En Configuración de envíos elige UPS, USPS o Comparar transportistas habilitados.','Check carrier activation, credentials, allowed services and dispatch origin on the backend. In Shipping settings, select UPS, USPS or Compare enabled carriers.'],
   SHIPPING_PACKAGE_NOT_CONFIGURED:['Revisa el peso total y las medidas exteriores de envío en Presentaciones y precios. Cada empaque comprado se envía como un paquete independiente; máximo 50 por regla.','Check total shipping weight and outer dimensions in Variants and prices. Each purchased pack ships as a separate parcel; at most 50 per rule.'],
   CARRIER_RATE_UNAVAILABLE:['El transportista no ofrece una tarifa para los paquetes y la dirección indicados. Revisa los servicios permitidos y las medidas.','The carrier has no rate for these packages and address. Check allowed services and measurements.'],
   CARRIER_UNAVAILABLE:['El transportista no responde o rechazó la consulta. Conservamos los datos; vuelve a calcular el envío.','The carrier is unavailable or rejected the request. Your details are saved; recalculate shipping.'],
   TAX_NOT_CONFIGURED:['No hay una regla de impuestos aplicable a todos los productos y al ZIP de entrega. Revisa y publica las reglas en Impuestos.','No tax rule applies to all products and the delivery ZIP. Review and publish the rules in Taxes.'],
   SHIPPING_OR_TAX_NOT_CONFIGURED:['Hay configuraciones de env\u00edo o impuestos creadas, pero ninguna regla publicada aplicable. Revisa Configuraci\u00f3n de env\u00edos e Impuestos.','Shipping or tax settings exist, but no applicable published rule is available. Review Shipping settings and Taxes.'],
ORDER_NOT_PAID:['El pago aún no está confirmado. Actualiza el pedido antes de preparar el envío.','Payment is not confirmed yet. Refresh the order before preparing delivery.'],ORDER_VERSION_CONFLICT:['Otra persona actualizó el pedido. Conservamos tu nota; recarga el estado y revisa antes de continuar.','Someone else updated the order. Your note is preserved; reload its status and review before continuing.'],INVALID_ORDER_TRANSITION:['Este cambio no está permitido en la etapa actual. Recarga el estado del pedido.','This change is not allowed at the current stage. Reload the order status.'],OUT_OF_STOCK:['No hay stock suficiente. Revisa las cantidades y vuelve a calcular.','Not enough stock. Review quantities and calculate again.'],SALE_CHANGED:['Cambió la disponibilidad o el precio. Vuelve a calcular la venta.','Availability or price changed. Calculate the sale again.'],QUOTE_EXPIRED:['La cotización venció. Vuelve a calcular la venta.','The quote expired. Calculate the sale again.'],CUSTOMER_EXISTS:['Este correo ya pertenece a un cliente. Selecciónalo en la lista.','This email belongs to an existing customer. Select them from the list.'],OUTSIDE_DELIVERY_AREA:['La dirección está fuera de la cobertura de entrega.','The address is outside the delivery area.'],STAFF_PERMISSION_DENIED:['No tienes permiso para esta operación.','You do not have permission for this operation.'],NOT_FOUND:['La operación o el registro ya no están disponibles.','The operation or record is no longer available.'],KEY_REUSED:['El intento no coincide con los datos originales. Vuelve a calcular.','This attempt does not match the original data. Calculate again.'],INVALID_SALE_REQUEST:['El servidor no pudo validar esta venta. Conservamos los datos; actualiza los pedidos y vuelve a calcular.','The server could not validate this sale. Your data is preserved; refresh orders and calculate again.']};
  setError(messages[code]?.[es?0:1]||(es?'No pudimos completar la operación. Conservamos los datos; puedes reintentar.':'We could not complete the operation. Your data is preserved; you can retry.'));requestAnimationFrame(()=>notice.current?.focus());
 },[es,onSessionExpired]);
 const orderLanguages=[...new Set((orderLocales||[locale]).filter((value):value is 'es'|'en'=>value==='es'||value==='en'))].sort().join(',');
 const load=useCallback(async()=>{
  const sequence=++loadSequence.current,pages:Record<string,number>={};
  const [o,...results]=await Promise.all([api('options?locale='+locale),...orderLanguages.split(',').filter(Boolean).map(async language=>{
   const result=await api('orders?locale='+language+(archivedView?'&archived=true':''));
   if(Number.isInteger(result.nextPage))pages[language]=result.nextPage;
   return result.items.map((row:Omit<Row,'orderLocale'>)=>({...row,orderLocale:language as 'es'|'en'}));
  })]);
  if(sequence!==loadSequence.current)return;
  setNextPages(pages);setCustomers(o.customers);setOffers(o.offers);
  setRows(results.flat().sort((a:Row,b:Row)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()||b.id.localeCompare(a.id)));setReady(true);
 },[locale,orderLanguages,archivedView]);
 const loadOlder=async()=>{
  const results=await Promise.all(Object.entries(nextPages).map(async([language,page])=>({language,...await api('orders?locale='+language+(archivedView?'&archived=true':'')+'&page='+page)})));
  const pages:Record<string,number>={},extra=results.flatMap(result=>{if(Number.isInteger(result.nextPage))pages[result.language]=result.nextPage;return result.items.map((row:Row)=>({...row,orderLocale:result.language as 'es'|'en'}));});
  setNextPages(pages);setRows(current=>[...new Map([...current,...extra].map(row=>[row.id,row])).values()].sort((a,b)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()||b.id.localeCompare(a.id)));
 };
 const readOrder=async(id:string,language:'es'|'en'):Promise<Order>=>({...await api('orders/'+id+'?locale='+language),orderLocale:language});
 useEffect(()=>{let live=true;void load().catch(e=>{if(live)fail(e);});return()=>{live=false;};},[load,fail]);
 useEffect(()=>{onDirtyChange((editing&&!order)||progressDirty||!!cancellation||!!archiveDialog);return()=>onDirtyChange(false);},[editing,order,progressDirty,cancellation,archiveDialog,onDirtyChange]);
 const run=async(work:()=>Promise<void>)=>{if(lock.current)return false;lock.current=true;setBusy(true);setError('');try{await work();return true;}catch(e){fail(e);return false;}finally{lock.current=false;setBusy(false);}};
 const moveOrder=async(row:Row,body:Transition):Promise<MoveResult>=>{
  if(lock.current)return{ok:false,code:'BUSY',uncertain:true};
  lock.current=true;setBusy(true);
  try{
   const accepted=await api('orders/'+row.id+'/transition',{...body,locale:row.orderLocale});
   if(!accepted.fulfillment)throw Error('INVALID_RECEIPT');
   setRows(current=>current.map(item=>item.id===row.id?{...item,fulfillment:accepted.fulfillment}:item));
   setOrder(current=>current?.id===row.id?{...current,fulfillment:accepted.fulfillment}:current);
   if(order?.id===row.id)void readOrder(row.id,row.orderLocale).then(fresh=>setOrder(current=>current?.id===row.id?fresh:current)).catch(()=>{});
   notifyAdmin(es?'Etapa del pedido actualizada.':'Order stage updated.','success');return{ok:true};
  }catch(cause){
   if(cause instanceof SaleError){
    if(cause.status===401){onSessionExpired();return{ok:false,code:cause.code,uncertain:false};}
    if(cause.status<500){await load().catch(()=>{});return{ok:false,code:cause.code,uncertain:false};}
    return{ok:false,code:cause.code,uncertain:true};
   }
   return{ok:false,code:'UNAVAILABLE',uncertain:true};
  }finally{lock.current=false;setBusy(false);}
 };
 const archiveOrder=async(row:Row,body:ArchiveCommand):Promise<MoveResult>=>{
  if(lock.current)return{ok:false,code:'BUSY',uncertain:true};lock.current=true;setBusy(true);
  try{
   const accepted=await api('orders/'+row.id+'/archive',{...body,locale:row.orderLocale});
   if(!accepted.archive||accepted.archive.archived!==body.archived)throw Error('INVALID_RECEIPT');
   setRows(current=>current.filter(item=>item.id!==row.id));setOrder(null);setEditing(false);
   await load().catch(()=>{setNextPages({});});
   notifyAdmin(body.archived?(es?'Pedido archivado.':'Order archived.'):(es?'Pedido restaurado.':'Order restored.'),'success');return{ok:true};
  }catch(cause){
   if(cause instanceof SaleError&&cause.status<500){if(cause.status===401)onSessionExpired();else await load().catch(()=>{});return{ok:false,code:cause.code,uncertain:false};}
   return{ok:false,code:'UNAVAILABLE',uncertain:true};
  }finally{lock.current=false;setBusy(false);}
 };
 const openArchive=(row:Row)=>{if(((editing&&!order)||progressDirty)&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;setArchiveDialog({row,open:true,unresolved:false});};
 const changed=()=>{setFieldIssues([]);setQuote(null);confirmId.current=null;setError('');};
 const newSale=()=>{if(((editing&&!order)||progressDirty)&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;setFieldIssues([]);setEditing(true);setCustomerId('');setCustomer({...empty});setChannel('admin');setLines([]);setQuote(null);setOrder(null);command.current=null;confirmId.current=null;setError('');};
 function duplicateOrder(source:Order){
  if(!canCreate||busy||!ready)return;
  if(((editing&&!order)||progressDirty)&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;
  setCustomerId(customers.find(c=>c.email===source.customer.email)?.id||'');setCustomer({...empty,...source.address,name:source.customer.name,email:source.customer.email});
  setChannel('admin');setLines(source.lines.map(line=>({variantId:line.variantId,quantity:line.quantity})));setEditing(true);setOrder(null);setQuote(null);setProgressDirty(false);command.current=null;confirmId.current=null;setError('');
  notifyAdmin(es?'Copia preparada. Calcula la nueva venta para verificar precios y stock actuales.':'Copy prepared. Calculate the new sale to check current prices and stock.','info');
 }
 const issue=(id:string)=>fieldIssues.find(i=>i.id===id);
 const issueAttributes=(id:string)=>({'aria-invalid':!!issue(id),'aria-describedby':issue(id)?id+'-error':undefined});
 const fieldError=(id:string)=>issue(id)?<span className={styles.fieldError} id={id+'-error'} role="alert">{issue(id)!.message}</span>:null;
 const validateForm=()=>{const issues=validateSaleForm({customerId,customer,customers,offers,lines,channel},locale);setFieldIssues(issues);if(!issues.length)return true;const first=issues[0];setError((es?'Revisa ':'Check ')+first.label+': '+first.message);setQuote(null);requestAnimationFrame(()=>{const input=document.getElementById(first.id);input?.scrollIntoView({block:'center',behavior:'smooth'});input?.focus({preventScroll:true});});return false;};
 return <section className={styles.module} data-sales-editor>
  {!order&&<nav className={styles.views} aria-label={es?'Vista de pedidos':'Order view'}>{[false,true].map(archived=><Button key={String(archived)} variant="outline" aria-pressed={archivedView===archived} disabled={busy||progressDirty||!!archiveDialog||!!cancellation} onClick={()=>{if(archivedView===archived)return;if(editing&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;setEditing(false);setQuote(null);setReady(false);setError('');setArchivedView(archived);}}>{archived?(es?'Archivados':'Archived'):(es?'Activos':'Active')}</Button>)}</nav>}
  {archiveDialog?.unresolved&&!archiveDialog.open&&<p role="status">{es?'Hay un archivo pendiente de confirmar.':'An archive change still needs confirmation.'} <Button variant="outline" onClick={()=>setArchiveDialog({...archiveDialog,open:true})}>{es?'Reintentar archivo':'Retry archive change'}</Button></p>}
  {archiveDialog&&<OrderArchiveDialog row={archiveDialog.row} locale={locale} open={archiveDialog.open} onSubmit={body=>archiveOrder(archiveDialog.row,body)} onComplete={()=>setArchiveDialog(null)} onDismiss={uncertain=>uncertain?setArchiveDialog({...archiveDialog,open:false,unresolved:true}):setArchiveDialog(null)}/>}
  {!order&&<div className={styles.toolbar}><>{!trackingOnly&&<Button disabled={busy||!ready||!canCreate||!!archiveDialog||archivedView} onClick={newSale}>{es?'Nueva venta':'New sale'}</Button>}</><RefreshButton label={es?'Actualizar pedidos':'Refresh orders'} disabled={busy||!!archiveDialog} onClick={()=>void run(async()=>{await load();notifyAdmin(es?'Pedidos actualizados.':'Orders updated.','success');})}/></div>}
  {error&&<p ref={notice} tabIndex={-1} role="alert" className={styles.error}>{error}</p>}
  {!ready&&!error&&<p role="status">{es?'Cargando clientes y pedidos…':'Loading customers and orders…'}</p>}
  {!order&&!canCreate&&!trackingOnly&&<p>{es?'Tienes acceso de consulta. Crear ventas requiere un permiso adicional.':'You have read access. Creating sales requires an additional permission.'}</p>}
  {editing&&!order&&<form className={styles.form} noValidate onSubmit={e=>{e.preventDefault();if(!validateForm())return;void run(async()=>{
   const payload={locale,channel,customerId:customerId||null,customer:customerId?null:customer,lines},signature=JSON.stringify(payload);if(command.current?.signature!==signature)command.current={signature,id:crypto.randomUUID()};
   setQuote(await api('quote',{...payload,requestId:command.current.id}));confirmId.current=null;
  });}}>
   <fieldset disabled={busy}><legend>{es?'1. Cliente y canal':'1. Customer and channel'}</legend><div className={styles.fields}>
    <label htmlFor="sale-customer">{es?'Cliente':'Customer'}<select {...issueAttributes('sale-customer')} id="sale-customer" value={customerId} onChange={e=>{setCustomerId(e.target.value);changed();}}><option value="">{es?'Nuevo cliente':'New customer'}</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name} · {c.email}</option>)}</select>{fieldError('sale-customer')}</label>
    <label htmlFor="sale-channel">{es?'Canal de origen':'Source channel'}<select {...issueAttributes('sale-channel')} id="sale-channel" value={channel} onChange={e=>{setChannel(e.target.value);changed();}}><option value="admin">Admin</option><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="other">{es?'Otro':'Other'}</option></select>{fieldError('sale-channel')}</label>
   </div>
   {customerId?<address className={styles.customerPreview}>{customers.find(c=>c.id===customerId)?.name}<br/>{customers.find(c=>c.id===customerId)?.address.street}<br/>{customers.find(c=>c.id===customerId)?.address.city}, {customers.find(c=>c.id===customerId)?.address.state} {customers.find(c=>c.id===customerId)?.address.postalCode}</address>:<div className={styles.fields}>{(['name','email','phone','street','line2','city','postalCode']as const).map(key=><label key={key} htmlFor={'sale-'+key}>{({name:es?'Nombre completo':'Full name',email:es?'Correo':'Email',phone:es?'Teléfono (opcional)':'Phone (optional)',street:es?'Dirección':'Street address',line2:es?'Apartamento (opcional)':'Apartment (optional)',city:es?'Ciudad':'City',postalCode:'ZIP'})[key]}<input {...issueAttributes('sale-'+key)} id={'sale-'+key} type={key==='email'?'email':key==='phone'?'tel':'text'} inputMode={key==='postalCode'?'numeric':key==='phone'?'tel':undefined} autoComplete={key==='email'?'email':key==='phone'?'tel':key==='postalCode'?'postal-code':undefined} required={!['phone','line2'].includes(key)} maxLength={['phone','line2'].includes(key)?120:200} pattern={key==='postalCode'?'[0-9]{5}':undefined} value={customer[key]} onChange={e=>{setCustomer({...customer,[key]:e.target.value});changed();}}/>{fieldError('sale-'+key)}</label>)}</div>}
   <p className={styles.help}>{es?'Entrega en Florida, Estados Unidos. La cobertura y los importes se verifican al calcular la venta.':'Delivery in Florida, United States. Coverage and totals are checked when calculating the sale.'}</p></fieldset>
   <fieldset disabled={busy}><legend>{es?'2. Productos':'2. Products'}</legend><div className={styles.lines}>{lines.map((line,i)=><div className={styles.line} key={i}><label htmlFor={'sale-product-'+i}>{es?'Presentación':'Product size'}<select {...issueAttributes('sale-product-'+i)} id={'sale-product-'+i} value={line.variantId} onChange={e=>{setLines(lines.map((l,n)=>n===i?{...l,variantId:e.target.value}:l));changed();}} required><option value="">{es?'Selecciona un producto':'Select a product'}</option>{offers.map(o=><option key={o.variantId} value={o.variantId} disabled={o.availableQuantity<1||lines.some((l,n)=>n!==i&&l.variantId===o.variantId)}>{o.name} · {o.units} {es?'unidades':'pieces'} · {money(o.unitPriceMinor)} · {es?'stock':'stock'} {o.availableQuantity}</option>)}</select>{fieldError('sale-product-'+i)}</label><label htmlFor={'sale-quantity-'+i}>{es?'Cantidad':'Quantity'}<input {...issueAttributes('sale-quantity-'+i)} id={'sale-quantity-'+i} type="number" min="1" max="99" required value={line.quantity} onChange={e=>{setLines(lines.map((l,n)=>n===i?{...l,quantity:Number(e.target.value)}:l));changed();}}/>{fieldError('sale-quantity-'+i)}</label><Button type="button" variant="outline" onClick={()=>{setLines(lines.filter((_,n)=>n!==i));changed();}} aria-label={(es?'Quitar producto ':'Remove product ')+(i+1)}>{es?'Quitar':'Remove'}</Button></div>)}</div><Button id="sale-add-product" {...issueAttributes('sale-add-product')} type="button" variant="outline" disabled={lines.length>=20} onClick={()=>{setLines([...lines,{variantId:'',quantity:1}]);changed();}}>{es?'Agregar producto':'Add product'}</Button>{fieldError('sale-add-product')}<p className={styles.help}>{es?'El stock no se reserva al calcular. Se comprueba otra vez al confirmar.':'Calculating does not reserve stock. Stock is checked again on confirmation.'}</p></fieldset>
   <Button type="submit" disabled={busy}>{es?'Calcular venta':'Calculate sale'}</Button>
  </form>}
  {quote&&editing&&!order&&<section className={styles.summary} aria-labelledby="sale-review-title"><h2 id="sale-review-title">{es?'3. Revisa y confirma':'3. Review and confirm'}</h2><p>{quote.customer.name} · {quote.customer.email}</p><p>{quote.address.street}, {quote.address.city}, FL {quote.address.postalCode}</p><p>{es?'Cotización válida hasta':'Quote valid until'} {new Date(quote.expiresAt).toLocaleTimeString(es?'es-US':'en-US')}</p><ul>{quote.lines.map(l=><li key={l.variantId}>{l.quantity} × {l.name}{l.units?` · ${l.units} ${es?'unidades por empaque':'pieces per pack'}`:''} <strong>{money(l.lineTotalMinor)}</strong></li>)}</ul><dl><dt>Subtotal</dt><dd>{money(quote.subtotalMinor)}</dd><dt>{es?'Envío':'Shipping'}</dt><dd>{money(quote.shippingMinor)}</dd><dt>{es?'Impuesto':'Tax'}</dt><dd>{money(quote.taxMinor)}</dd><dt>Total</dt><dd><strong>{money(quote.totalMinor)}</strong></dd></dl><Button disabled={busy} onClick={()=>void run(async()=>{confirmId.current??=crypto.randomUUID();const accepted=await api('orders',{locale,quoteId:quote.id,requestId:confirmId.current});setOrder({...accepted,orderLocale:locale});setQuote(null);notifyAdmin(es?'Venta registrada.':'Sale recorded.','success');void load().catch(()=>{});})}>{es?'Confirmar venta':'Confirm sale'}</Button></section>}
  {order&&<OrderDocument key={order.id} order={order} locale={locale} onBack={()=>{if((progressDirty||cancellation)&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;setOrder(null);setEditing(false);setProgressDirty(false);setCancellation(null);}}
   payment={order.source==='assisted'&&<OrderPayment key={order.id} locale={locale} orderLocale={order.orderLocale} total={order.totalMinor} value={order.payment} canRecord={!trackingOnly&&paymentLocales.includes(order.orderLocale)} blocked={!!order.archive?.archived||order.fulfillment?.state==='cancelled'} busy={busy||!!cancellation||!!archiveDialog} onDirtyChange={setPaymentDirty} onSubmit={body=>run(async()=>{await api('orders/'+order.id+'/payment',body);setOrder(await readOrder(order.id,order.orderLocale));setError('');notifyAdmin(es?'Pago registrado e ingreso generado.':'Payment recorded and income generated.','success');void load().catch(()=>{});})} onReload={()=>run(async()=>{setOrder(await readOrder(order.id,order.orderLocale));setError('');notifyAdmin(es?'Estado del pago actualizado.':'Payment status updated.','success');})}/>}
   actions={<>{canTransition&&(transitionLocales||[locale]).includes(order.orderLocale)&&<Button type="button" variant="outline" disabled={busy||!!cancellation||!!archiveDialog} onClick={()=>openArchive({...order,customerName:order.customer.name})}>{order.archive?.archived?(es?'Restaurar pedido':'Restore order'):(es?'Archivar pedido':'Archive order')}</Button>}{!order.archive?.archived&&canTransition&&(transitionLocales||[locale]).includes(order.orderLocale)&&<Button type="button" variant="outline" disabled={busy||paymentDirty||(!cancellation&&(!['paid','test_confirmed'].includes(order.state)||!['pending','preparing','ready'].includes(order.fulfillment?.state||'pending')))} title={es?'Disponible antes del despacho. No emite reembolso.':'Available before dispatch. Does not issue a refund.'} onClick={()=>setCancellation({open:true,unresolved:!!cancellation?.unresolved})}>{cancellation?.unresolved?(es?'Resolver cancelación':'Resolve cancellation'):(es?'Cancelar pedido':'Cancel order')}</Button>}{canCreate&&<Button type="button" variant="outline" disabled={busy||!!cancellation||!!archiveDialog} onClick={()=>duplicateOrder(order)}>{es?'Duplicar venta':'Duplicate sale'}</Button>}</>}

   fulfillment={order.fulfillment&&<><OrderFulfillment locale={locale} orderId={order.id} value={order.fulfillment} canTransition={!order.archive?.archived&&canTransition&&(transitionLocales||[locale]).includes(order.orderLocale)} busy={busy||paymentDirty||!!cancellation||!!archiveDialog} onDirtyChange={setProgressDirty} onTransition={body=>run(async()=>{await api('orders/'+order.id+'/transition',{...body,locale:order.orderLocale});setOrder(await readOrder(order.id,order.orderLocale));notifyAdmin(es?'Pedido actualizado.':'Order updated.','success');void load().catch(()=>{});})} onReload={()=>void run(async()=>{setOrder(await readOrder(order.id,order.orderLocale));notifyAdmin(es?'Pedido actualizado.':'Order updated.','success');void load().catch(()=>{});})}/><OrderLabels locale={locale} orderLocale={order.orderLocale} orderId={order.id}/></>}
   notifications={order.source==='web'&&<OrderEmails locale={locale} items={order.emails||[]} enabled={!!order.emailsEnabled}/>}
  />}
  {order&&cancellation&&<OrderMoveDialog row={{...order,customerName:order.customer.name}} target="cancelled" locale={locale} open={cancellation.open} onSubmit={body=>moveOrder({...order,customerName:order.customer.name},body)} onComplete={()=>setCancellation(null)} onDismiss={uncertain=>uncertain?setCancellation({open:false,unresolved:true}):setCancellation(null)}/>}
  {!order&&ready&&<OrderBoard rows={rows} locale={locale} archivedView={archivedView} onArchive={openArchive} busy={busy||!!archiveDialog}
   canMove={row=>canTransition&&(transitionLocales||[locale]).includes(row.orderLocale)} onMove={moveOrder} onDirtyChange={setProgressDirty}
   onOpen={row=>void run(async()=>{if(((editing&&!order)||progressDirty)&&!window.confirm(es?'¿Descartar los cambios sin guardar?':'Discard unsaved changes?'))return;setOrder(await readOrder(row.id,row.orderLocale));setEditing(false);setQuote(null);})}
  />}
  {!order&&ready&&Object.keys(nextPages).length>0&&<Button variant="outline" disabled={busy||progressDirty||!!archiveDialog} onClick={()=>void run(loadOlder)}>{es?'Cargar más pedidos':'Load more orders'}</Button>}
 </section>;
}
