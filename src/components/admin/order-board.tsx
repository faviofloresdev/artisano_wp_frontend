'use client';
import {Button} from '@/components/ui/button';
import {useEffect,useRef,useState} from 'react';
import {fulfillmentLabels,type Fulfillment,type Transition} from './order-fulfillment';
import {OrderMoveDialog,type MoveResult,type MoveTarget} from './order-move-dialog';
import styles from './order-board.module.css';

export type OrderArchive={archived:boolean;version:number;archivedAt:string|null;archivedBy:string|null;archivedByName:string|null};
export type OrderBoardRow={orderLocale:'es'|'en';archive?:OrderArchive;source?:'assisted'|'web';id:string;state:string;fulfillment?:Fulfillment;customerName:string;totalMinor:number;channel:string;createdAt:string};
type Stage='payment'|'pending'|'preparing'|'ready'|'shipped'|'delivered'|'cancelled'|'archived';
function stage(row:OrderBoardRow):Stage{
 if(row.state==='cancelled')return 'cancelled';
 if(!['paid','test_confirmed'].includes(row.state))return 'payment';
 return row.fulfillment?.state||'pending';
}
export function OrderBoard({rows,locale,busy,archivedView=false,onArchive,canMove=()=>false,onMove,onDirtyChange,onOpen}:{rows:OrderBoardRow[];locale:'es'|'en';busy:boolean;archivedView?:boolean;onArchive?:(row:OrderBoardRow)=>void;canMove?:(row:OrderBoardRow)=>boolean;onMove?:(row:OrderBoardRow,body:Transition)=>Promise<MoveResult>;onDirtyChange?:(dirty:boolean)=>void;onOpen:(row:OrderBoardRow)=>void}){
 const es=locale==='es';
 const [dragging,setDragging]=useState<string|null>(null),[over,setOver]=useState<Stage|null>(null),[move,setMove]=useState<{row:OrderBoardRow;target:MoveTarget;open:boolean;unresolved:boolean}|null>(null);
 const drag=useRef<OrderBoardRow|null>(null),pending=!!move;
 useEffect(()=>{onDirtyChange?.(pending);return()=>onDirtyChange?.(false);},[pending,onDirtyChange]);
 const next=(row:OrderBoardRow):MoveTarget|undefined=>({pending:'preparing',preparing:'ready',ready:'shipped',shipped:'delivered'} as Record<string,MoveTarget>)[stage(row)];
 const movable=(row:OrderBoardRow)=>!archivedView&&!row.archive?.archived&&!busy&&!pending&&!!onMove&&canMove(row)&&!!next(row);
 const canTarget=(row:OrderBoardRow,target:Stage)=>movable(row)&&(next(row)===target||(target==='cancelled'&&['pending','preparing','ready'].includes(stage(row))));
 const begin=(row:OrderBoardRow,target:MoveTarget)=>{if(canTarget(row,target))setMove({row,target,open:true,unresolved:false});};
 const labels:Record<Stage,string>=es?{payment:'Por confirmar',pending:'Por preparar',preparing:'En preparación',ready:'Listos para despacho',shipped:'Enviados',delivered:'Entregados',cancelled:'Cancelados',archived:'Archivados'}:{payment:'Awaiting payment',pending:'To prepare',preparing:'Preparing',ready:'Ready to ship',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled',archived:'Archived'};
 const columns:Stage[]=['payment','pending','preparing','ready','shipped','delivered','cancelled'];
 const visible:Stage[]=archivedView?['archived']:columns.filter(value=>value!=='payment'||rows.some(row=>stage(row)===value));
 const paymentLabel=(state:string)=>({paid:es?'Pagado':'Paid',pending:es?'Pago pendiente':'Payment pending',creating:es?'Pago en proceso':'Payment in progress',review:es?'Revisar pago':'Review payment',cancelled:es?'Cancelado':'Cancelled',test_confirmed:es?'Venta registrada':'Sale recorded'} as Record<string,string>)[state]||state;
 const money=(value:number)=>new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(value/100);
 return <section className={styles.section} data-order-board data-archive-view={archivedView}>
  <div className={styles.title}><h2>{archivedView?(es?'Pedidos archivados':'Archived orders'):(es?'Tablero de pedidos':'Orders board')}</h2><span>{rows.length} {es?'pedidos':'orders'}</span></div>
  {move?.unresolved&&!move.open&&<div className={styles.unresolved} role="status">{es?'Hay un cambio pendiente de confirmar.':'An order change still needs confirmation.'}<Button variant="outline" onClick={()=>setMove({...move,open:true})}>{es?'Reintentar cambio':'Retry change'}</Button></div>}
  <div className={styles.board} role="region" aria-label={es?'Tablero de pedidos por etapa. Desplázate para ver todas las columnas.':'Orders by stage. Scroll to see all columns.'} tabIndex={0} onDragOver={event=>{if(!drag.current)return;const box=event.currentTarget.getBoundingClientRect();if(event.clientX>box.right-48)event.currentTarget.scrollLeft+=14;else if(event.clientX<box.left+48)event.currentTarget.scrollLeft-=14;}}>
   {visible.map(value=>{const items=archivedView?rows:rows.filter(row=>stage(row)===value);return <section className={styles.column} data-order-column={value} data-can-drop={!!dragging&&!!drag.current&&canTarget(drag.current,value)} data-drag-over={over===value} key={value} aria-labelledby={'order-column-'+value}
    onDragOver={event=>{const row=drag.current;if(row&&canTarget(row,value)){event.preventDefault();event.dataTransfer.dropEffect='move';setOver(value);}}}
    onDragLeave={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))setOver(null);}}
    onDrop={event=>{event.preventDefault();const row=drag.current;if(row&&canTarget(row,value))begin(row,value as MoveTarget);drag.current=null;setDragging(null);setOver(null);}}>
    <header className={styles.columnHeader}><span className={styles.dot} data-stage={value} aria-hidden="true"/><h3 id={'order-column-'+value}>{labels[value]}</h3><span className={styles.count} aria-label={es?'Cantidad de pedidos':'Order count'}>{items.length}</span></header>
    <ul className={styles.cards} tabIndex={0} aria-label={labels[value]}>{items.length?items.map(row=><li className={styles.card} key={row.id} data-order-row data-order-id={row.id} data-dragging={dragging===row.id} draggable={movable(row)}
     onDragStart={event=>{if(!movable(row)){event.preventDefault();return;}drag.current=row;setDragging(row.id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',row.id);}}
     onDragEnd={()=>{drag.current=null;setDragging(null);setOver(null);}}>
     <div className={styles.cardHeader}><h4 title={row.id}>#{row.id.slice(0,8).toUpperCase()}</h4><span className={styles.payment} data-payment={row.state}>{paymentLabel(row.state)}</span></div>
     <div className={styles.customer}><strong>{row.customerName}</strong><time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString(es?'es-US':'en-US',{dateStyle:'medium',timeStyle:'short'})}</time></div>
     <div className={styles.origin}><span>{row.source==='web'?(es?'Tienda web':'Online store'):({admin:es?'Administración':'Admin',whatsapp:'WhatsApp',instagram:'Instagram'} as Record<string,string>)[row.channel]||row.channel}</span><span>{row.orderLocale.toUpperCase()}</span></div>{archivedView&&<p className={styles.archiveInfo}>{row.fulfillment?fulfillmentLabels[locale][row.fulfillment.state]:paymentLabel(row.state)}{row.archive?.archivedAt&&<><br/>{es?'Archivado':'Archived'}: {new Date(row.archive.archivedAt).toLocaleDateString(es?'es-US':'en-US')}</>}</p>}
     <div className={styles.footer}>
      <div className={styles.total}><small>Total USD</small><strong>{money(row.totalMinor)}</strong></div>
      <div className={styles.actions} data-order-actions>
       <Button type="button" variant="outline" className={!movable(row)?styles.full:undefined} disabled={busy||pending} onClick={()=>onOpen(row)}>{es?'Ver pedido':'View order'}</Button>
       {movable(row)&&<Button type="button" onClick={()=>begin(row,next(row)!)}>{({preparing:es?'Preparar':'Prepare',ready:es?'Preparación lista':'Ready to ship',shipped:es?'Despachar':'Dispatch',delivered:es?'Entregar':'Deliver'} as Record<string,string>)[next(row)!]}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></Button>}
       <div className={styles.secondary}>
       {onArchive&&canMove(row)&&<Button type="button" variant="outline" className={styles.archive} disabled={busy||pending} onClick={()=>onArchive(row)}>{archivedView?(es?'Restaurar':'Restore'):(es?'Archivar':'Archive')}</Button>}
       {canTarget(row,'cancelled')&&<Button type="button" variant="outline" className={styles.cancel} onClick={()=>begin(row,'cancelled')}>{es?'Cancelar pedido':'Cancel order'}</Button>}
       </div>
      </div>
     </div>
     <span className={styles.reference}>{row.id}</span>
    </li>):<li className={styles.empty}>{archivedView?(es?'No hay pedidos archivados':'No archived orders'):(es?'Sin pedidos en esta etapa':'No orders in this stage')}</li>}</ul>
   </section>;})}
  </div>
  {move&&onMove&&<OrderMoveDialog key={move.row.id+move.target} row={move.row} target={move.target} locale={locale} open={move.open} onSubmit={body=>onMove(move.row,body)} onComplete={()=>setMove(null)} onDismiss={uncertain=>uncertain?setMove({...move,open:false,unresolved:true}):setMove(null)}/>}
 </section>;
}
