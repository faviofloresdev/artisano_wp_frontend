'use client';
import {suggestedProductsTotal} from './recurring-totals';
import {Button} from '@/components/ui/button';
import styles from './recurring-items-field.module.css';
export type RecurringPlan={id:string;name:string;intervalMonths:string;items:{variantId:string;priceMinor:number;defaultQuantity?:number}[]};
export function RecurringItemsField({id,value,kind,locale,disabled,variants,plan,onChange}:{id:string;value:any[];kind:'plans'|'subscriptions';locale:'es'|'en';disabled:boolean;variants:{id:string;label:string}[];plan?:RecurringPlan;onChange:(lines:any[])=>void}){
 const es=locale==='es',offers=kind==='plans'?variants:variants.filter(v=>plan?.items.some(o=>o.variantId===v.id)),money=(n:number)=>new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(n/100);
 const lines=(Array.isArray(value)?value:[]).map(line=>kind==='plans'?{variantId:line.variantId,priceMinor:line.priceMinor,defaultQuantity:line.defaultQuantity??1}:{variantId:line.variantId,quantity:line.quantity});
 const available=offers.filter(v=>!lines.some(line=>line.variantId===v.id));
 function change(index:number,name:string,n:any){onChange(lines.map((line,i)=>i===index?{...line,[name]:n}:line));}
 const priceFor=(variantId:string,index:number)=>disabled&&value[index]?.unitPriceMinor!==undefined?value[index].unitPriceMinor:plan?.items.find(o=>o.variantId===variantId)?.priceMinor;
 const total=kind==='subscriptions'?lines.reduce((sum,line,index)=>sum+(priceFor(line.variantId,index)||0)*(line.quantity||0),0):suggestedProductsTotal(lines);
 return <div className={styles.root} id={id} data-recurring-items={kind}>
  <p>{kind==='plans'?(es?'Habilita las presentaciones que el cliente podrá elegir y su precio por empaque. El cliente no está obligado a llevarlas todas.':'Enable the variants customers can choose and set their price per pack. Set a suggested quantity, editable for each subscription. Customers do not have to select them all.'):(es?'Selecciona los productos y cantidades de este cliente. Todos se entregan con la frecuencia del plan.':'Select this customer’s products and quantities. They all follow the plan frequency.')}</p>
  <label htmlFor={id+'-add'}>{es?'Agregar presentación':'Add a variant'}</label><select id={id+'-add'} disabled={disabled||lines.length>=40||kind==='subscriptions'&&!plan} required={!lines.length} value="" onChange={e=>{const variantId=e.target.value;if(variantId)onChange([...lines,kind==='plans'?{variantId,priceMinor:'',defaultQuantity:1}:{variantId,quantity:plan?.items.find(o=>o.variantId===variantId)?.defaultQuantity??1}]);}}><option value="">{es?'Selecciona una presentación':'Select a variant'}</option>{available.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select>
  {kind==='subscriptions'&&!plan&&<p>{es?'Elige primero un plan.':'Choose a plan first.'}</p>}
  {!available.length&&plan&&!lines.length&&<p>{es?'No hay presentaciones disponibles para este plan.':'No variants are available for this plan.'}</p>}
  <div className={styles.lines}>{lines.map((line,index)=>{const price=kind==='plans'?line.priceMinor:priceFor(line.variantId,index);return <div className={styles.line} key={line.variantId} data-recurring-line>
   <strong>{variants.find(v=>v.id===line.variantId)?.label||line.variantId}</strong>
   {kind==='plans'&&<label className={styles.quantity} htmlFor={`${id}-${index}-quantity`}><span>{es?'Cantidad sugerida':'Suggested quantity'}</span><input id={`${id}-${index}-quantity`} type="number" min={1} max={99} step={1} required disabled={disabled} value={line.defaultQuantity} onChange={e=>change(index,'defaultQuantity',e.target.value===''?'':Number(e.target.value))}/></label>}
   <label htmlFor={`${id}-${index}-number`}><span>{kind==='plans'?(es?'Precio por empaque (USD)':'Price per pack (USD)'):(es?'Cantidad de empaques':'Number of packs')}</span><input id={`${id}-${index}-number`} type="number" min={kind==='plans'?'.01':1} max={kind==='plans'?100000:99} step={kind==='plans'?'.01':1} required disabled={disabled} value={kind==='plans'?(price!==''&&price!==undefined?price/100:''):line.quantity??''} onChange={e=>change(index,kind==='plans'?'priceMinor':'quantity',e.target.value===''?'':kind==='plans'?Math.round(Number(e.target.value)*100):Number(e.target.value))}/></label>
   {kind==='subscriptions'&&<span className={styles.amount}>{money(price||0)} / {es?'empaque':'pack'}<b>{money((price||0)*(line.quantity||0))}</b></span>}
   <Button type="button" variant="outline" disabled={disabled} aria-label={(es?'Quitar ':'Remove ')+(variants.find(v=>v.id===line.variantId)?.label||'')} onClick={()=>onChange(lines.filter((_,i)=>i!==index))}>{es?'Quitar':'Remove'}</Button>
  </div>;})}</div>
  {lines.length>0&&<div className={styles.total} data-recurring-total aria-live="polite"><span>{kind==='plans'?(es?'Total sugerido de productos por ciclo':'Suggested product total per cycle'):(es?'Total de productos por ciclo':'Product total per cycle')}<small>{es?'Envío, aporte de ARTISANO e impuestos se calculan por separado.':'Shipping, ARTISANO contribution and taxes are calculated separately.'}</small></span><strong>{total===null?'\u2014':money(total)}</strong></div>}
 </div>;
}
