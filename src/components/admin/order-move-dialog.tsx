'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {fulfillmentLabels,type Transition} from './order-fulfillment';
import type {OrderBoardRow} from './order-board';
import styles from './order-move-dialog.module.css';

export type MoveTarget='preparing'|'ready'|'shipped'|'delivered'|'cancelled';
export type MoveResult={ok:true}|{ok:false;code:string;uncertain:boolean};
export function OrderMoveDialog({row,target,locale,open,onDismiss,onSubmit,onComplete}:{row:OrderBoardRow;target:MoveTarget;locale:'es'|'en';open:boolean;onDismiss:(uncertain:boolean)=>void;onSubmit:(body:Transition)=>Promise<MoveResult>;onComplete:()=>void}){
 const es=locale==='es',dialog=useRef<HTMLDialogElement>(null),lock=useRef(false),command=useRef<Transition|null>(null);
 const [note,setNote]=useState(''),[tracking,setTracking]=useState(''),[restock,setRestock]=useState(false),[busy,setBusy]=useState(false),[failure,setFailure]=useState<Extract<MoveResult,{ok:false}>|null>(null);
 useEffect(()=>{const element=dialog.current;if(open&&!element?.open)element?.showModal();else if(!open&&element?.open)element.close();},[open]);
 const uncertain=!!failure?.uncertain,terminal=!!failure&&!uncertain;
 const message=!failure?'':uncertain?(es?'No pudimos confirmar el resultado. Reintenta para verificar el mismo cambio sin duplicarlo.':'We could not confirm the result. Retry to verify the same change without repeating it.'):({
  ORDER_VERSION_CONFLICT:es?'Otra persona actualizó este pedido. Cierra y revisa su estado en el tablero antes de moverlo nuevamente.':'Someone else updated this order. Close and review its board status before moving it again.',
  INVALID_ORDER_TRANSITION:es?'Esta etapa ya no está disponible. Revisa el estado actualizado del pedido.':'This stage is no longer available. Review the updated order status.',
  ORDER_NOT_PAID:es?'El pago no está confirmado. No se puede avanzar la entrega.':'Payment is not confirmed. Delivery cannot advance.',
  STAFF_PERMISSION_DENIED:es?'No tienes permiso para actualizar este pedido.':'You do not have permission to update this order.',
 } as Record<string,string>)[failure.code]||(es?'No se pudo registrar este cambio. Cierra y revisa el pedido antes de continuar.':'This change could not be saved. Close and review the order before continuing.');
 return <dialog ref={dialog} className={styles.dialog} data-order-move onCancel={event=>{event.preventDefault();if(!busy)onDismiss(uncertain);}} aria-labelledby="order-move-title" aria-describedby="order-move-description">
  <form onSubmit={async event=>{event.preventDefault();if(lock.current||terminal)return;
   if(target==='cancelled'&&!note.trim()){const field=event.currentTarget.querySelector<HTMLTextAreaElement>('#move-note');field?.setCustomValidity(es?'Escribe el motivo de la cancelación.':'Enter the cancellation reason.');field?.reportValidity();return;}
   lock.current=true;setBusy(true);
   command.current??={locale:row.orderLocale,requestId:crypto.randomUUID(),version:row.fulfillment?.version||1,target,trackingNumber:target==='shipped'?(tracking||null):null,note,...(target==='cancelled'?{restock}:{})};
   try{const result=await onSubmit(command.current);if(result.ok)onComplete();else setFailure(result);}catch{setFailure({ok:false,code:'UNAVAILABLE',uncertain:true});}finally{lock.current=false;setBusy(false);}
  }}>
   <header><div><p>#{row.id.slice(0,8).toUpperCase()} · {row.customerName}</p><h2 id="order-move-title">{target==='cancelled'?(es?'Cancelar pedido':'Cancel order'):(es?'Cambiar etapa del pedido':'Change order stage')}</h2></div><button type="button" className={styles.close} disabled={busy} aria-label={es?'Cerrar':'Close'} onClick={()=>onDismiss(uncertain)}>×</button></header>
   <p id="order-move-description">{es?'El pedido pasará a':'The order will move to'} <strong>{fulfillmentLabels[locale][target]}</strong>.</p>
   {target==='cancelled'&&<p>{es?'Esta acción cancela la entrega y no emite un reembolso. El pago conservará su estado.':'This cancels fulfillment and does not issue a refund. Payment status will remain unchanged.'}</p>}
   <fieldset disabled={busy||uncertain||terminal}>
    {target==='shipped'&&<label htmlFor="move-tracking">{es?'Número de guía o referencia de despacho':'Tracking number or dispatch reference'}<input id="move-tracking" pattern="[A-Z0-9][A-Z0-9\-]{2,62}[A-Z0-9]" maxLength={64} value={tracking} onChange={event=>setTracking(event.target.value.toUpperCase())} aria-describedby="move-tracking-help"/><small id="move-tracking-help">{es?'Con etiqueta generada puedes dejarlo vacío: se utiliza su guía automáticamente. Si el envío es manual, ingresa la referencia del transportista.':'Leave empty to use the generated label’s tracking number. For manual shipping, enter the carrier reference.'}</small></label>}
    <label htmlFor="move-note">{target==='cancelled'?(es?'Motivo de cancelación':'Cancellation reason'):(es?'Nota interna (opcional)':'Internal note (optional)')}<textarea id="move-note" required={target==='cancelled'} rows={3} maxLength={500} value={note} onChange={event=>{event.currentTarget.setCustomValidity('');setNote(event.target.value);}}/></label>
    {target==='cancelled'&&<label className={styles.checkbox}><input type="checkbox" checked={restock} onChange={event=>setRestock(event.target.checked)}/><span>{es?'Reintegrar las unidades al inventario':'Return units to inventory'}<small>{es?'Marca esta opción solo si los productos vuelven a estar disponibles para venta.':'Select only if these products will be available for sale again.'}</small></span></label>}
   </fieldset>
   {failure&&<p className={styles.error} role="alert">{message}</p>}
   <footer><Button type="button" variant="outline" disabled={busy} onClick={()=>onDismiss(uncertain)}>{terminal?(es?'Volver al tablero':'Back to board'):(es?'Cerrar':'Close')}</Button>{!terminal&&<Button type="submit" disabled={busy}>{busy?(es?'Guardando…':'Saving…'):uncertain?(es?'Reintentar':'Retry'):(target==='cancelled'?(es?'Confirmar cancelación':'Confirm cancellation'):(es?'Confirmar cambio':'Confirm change'))}</Button>}</footer>
  </form>
 </dialog>;
}
