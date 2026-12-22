'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import type {OrderBoardRow} from './order-board';
import type {MoveResult} from './order-move-dialog';
import styles from './order-move-dialog.module.css';
export type ArchiveCommand={locale:'es'|'en';requestId:string;version:number;archived:boolean};
export function OrderArchiveDialog({row,locale,open,onSubmit,onComplete,onDismiss}:{row:OrderBoardRow;locale:'es'|'en';open:boolean;onSubmit:(body:ArchiveCommand)=>Promise<MoveResult>;onComplete:()=>void;onDismiss:(uncertain:boolean)=>void}){
 const es=locale==='es',restoring=!!row.archive?.archived,dialog=useRef<HTMLDialogElement>(null),lock=useRef(false),command=useRef<ArchiveCommand|null>(null);
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState<Extract<MoveResult,{ok:false}>|null>(null);
 useEffect(()=>{if(open&&!dialog.current?.open)dialog.current?.showModal();else if(!open&&dialog.current?.open)dialog.current.close();},[open]);
 const uncertain=!!failure?.uncertain,terminal=!!failure&&!uncertain;
 const close=()=>{if(!busy)onDismiss(uncertain);};
 return <dialog ref={dialog} className={styles.dialog} data-order-archive onCancel={event=>{event.preventDefault();close();}} aria-labelledby="archive-title" aria-describedby="archive-description">
  <form onSubmit={async event=>{event.preventDefault();if(lock.current||terminal)return;lock.current=true;setBusy(true);
   command.current??={locale:row.orderLocale,requestId:crypto.randomUUID(),version:row.archive?.version||0,archived:!restoring};
   try{const result=await onSubmit(command.current);if(result.ok)onComplete();else setFailure(result);}catch{setFailure({ok:false,code:'UNAVAILABLE',uncertain:true});}finally{lock.current=false;setBusy(false);}
  }}>
   <header><div><p>#{row.id.slice(0,8).toUpperCase()} · {row.customerName}</p><h2 id="archive-title">{restoring?(es?'Restaurar pedido':'Restore order'):(es?'Archivar pedido':'Archive order')}</h2></div><button type="button" className={styles.close} disabled={busy} aria-label={es?'Cerrar':'Close'} onClick={close}>×</button></header>
   <p id="archive-description">{restoring?(es?'El pedido volverá al tablero en su etapa actual.':'The order will return to the board in its current stage.'):(es?'El pedido se guardará en Archivados. Podrás consultar su detalle y restaurarlo cuando lo necesites.':'The order will move to Archived. You can view its details and restore it whenever needed.')}</p>
   <p>{es?'El pago, los productos y el seguimiento se conservan.':'Payment, products and delivery progress are preserved.'}</p>
   {failure&&<p role="alert" className={styles.error}>{uncertain?(es?'No pudimos confirmar el resultado. Reintenta para verificar la misma operación sin duplicarla.':'We could not confirm the result. Retry to verify the same operation without repeating it.'):(es?'El pedido cambió o no tienes permiso para esta acción. Cierra y revisa la información actualizada.':'The order changed or you do not have permission for this action. Close and review the updated information.')}</p>}
   <footer><Button type="button" variant="outline" disabled={busy} onClick={close}>{es?'Cerrar':'Close'}</Button>{!terminal&&<Button type="submit" disabled={busy}>{busy?(es?'Guardando…':'Saving…'):uncertain?(es?'Reintentar':'Retry'):restoring?(es?'Restaurar':'Restore'):(es?'Archivar':'Archive')}</Button>}</footer>
  </form>
 </dialog>;
}
