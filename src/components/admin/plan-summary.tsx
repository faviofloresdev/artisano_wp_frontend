import {suggestedProductsTotal} from './recurring-totals';
import styles from './plan-summary.module.css';
export function planFrequency(value:string,locale:'es'|'en'){
 return ({'1':locale==='es'?'Mensual':'Monthly','3':locale==='es'?'Trimestral':'Every 3 months','6':locale==='es'?'Semestral':'Every 6 months'} as Record<string,string>)[value]||'—';
}
export function PlanSummary({values,locale,variants}:{values:Record<string,any>;locale:'es'|'en';variants:{id:string;label:string}[]}){
 const es=locale==='es',items=Array.isArray(values.items)?values.items:[],total=suggestedProductsTotal(items),money=total===null?'\u2014':new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(total/100);
 const start=values.billingStart==='specific_date'?(values.firstChargeDate|| (es?'Elige una fecha':'Choose a date')):values.billingStart==='next_month'?(es?'El próximo mes':'Next month'):(es?'Al confirmar la suscripción':'When the subscription is confirmed');
 return <aside className={styles.summary} data-plan-summary aria-live="polite"><span className={styles.eyebrow}>{es?'Resumen del plan':'Plan summary'}</span><span className={styles.totalLabel}>{es?'Total sugerido por ciclo':'Suggested total per cycle'}</span><strong data-plan-total>{money}</strong><span className={styles.frequency}>{planFrequency(values.intervalMonths,locale)} · {es?'productos · USD':'products · USD'}</span><p className={styles.totalHelp}>{es?'Con todas las presentaciones y cantidades sugeridas. El total del cliente depende de su selección. Envío e impuestos aparte.':'Based on all suggested variants and quantities. The customer total depends on their selection. Shipping and taxes excluded.'}</p><dl>
  <div><dt>{es?'Opciones del cliente':'Customer choices'}</dt><dd>{items.length} {es?'presentaciones para elegir':'variants to choose from'}</dd></div>
  <div><dt>{es?'Primer cobro':'First payment'}</dt><dd>{start}</dd></div>
  <div><dt>{es?'Pausar / saltar un ciclo':'Pause / skip a cycle'}</dt><dd>{values.allowPause?(es?'Permite pausar':'Pausing allowed'):(es?'Sin pausa':'No pausing')} · {values.allowSkip?(es?'permite saltar':'skipping allowed'):(es?'sin saltos':'no skipping')}</dd></div>
 </dl><p className={styles.notice}>{es?'Guardar crea la oferta del plan. La contratación se registra en Suscripciones; el cobro recurrente automático todavía no está habilitado.':'Saving creates the plan offer. Enrollment is recorded in Subscriptions; automatic recurring billing is not enabled yet.'}</p></aside>;
}
