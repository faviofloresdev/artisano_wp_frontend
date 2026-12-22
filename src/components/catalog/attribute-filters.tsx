'use client';
import styles from './attribute-filters.module.css';
import {useState} from 'react';
import Form from 'next/form';
import {Button} from '@/components/ui/button';
export type Selection={attributeId:string;value:string|string[]|boolean|{min?:number;max?:number}};
export type Facet={attributeId:string;label:string;dataType:string;options:{code:string;label:string;count:number}[];min?:number;max?:number};
export function AttributeFilters({choices,selected,action,q,category,features,locale}:{choices:Facet[];selected:Selection[];action:string;q:string;category?:string;features:string[];locale:'es'|'en'}){
 const [values,setValues]=useState(selected),es=locale==='es';
 const update=(id:string,value:Selection['value']|undefined)=>setValues(old=>[...old.filter(s=>s.attributeId!==id),...(value===undefined?[]:[{attributeId:id,value}])]);
 if(!choices.length&&!selected.length)return null;
 return <details open className={styles.root}><summary>{es?'Más filtros':'More filters'}</summary><Form scroll={false} action={action}>
 {q&&<input type="hidden" name="q" value={q}/>} {category&&<input type="hidden" name="category" value={category}/>} {features.map(f=><input key={f} type="hidden" name="features" value={f}/>)}
 <input type="hidden" name="attributeFilters" value="1"/>
 {choices.map(f=>{const v=values.find(x=>x.attributeId===f.attributeId)?.value;return <fieldset key={f.attributeId}><legend>{f.label}</legend>{['single_option','multi_option'].includes(f.dataType)?f.options.map(o=>{const checked=Array.isArray(v)?v.includes(o.code):v===o.code;return <label key={o.code}><input type="checkbox" name={'attr.'+f.attributeId} value={o.code} checked={checked} onChange={e=>{const items=Array.isArray(v)?v:typeof v==='string'?[v]:[],next=e.target.checked?[...items,o.code]:items.filter(x=>x!==o.code);update(f.attributeId,next.length?next:undefined);}}/><span>{o.label}</span><small>{o.count}</small></label>;}):f.dataType==='boolean'?<label>{es?'Valor':'Value'}<select name={'bool.'+f.attributeId} value={typeof v==='boolean'?String(v):''} onChange={e=>update(f.attributeId,e.target.value===''?undefined:e.target.value==='true')}><option value="">{es?'Todos':'All'}</option><option value="true">{es?'Sí':'Yes'}</option><option value="false">No</option></select></label>:<div className={styles.range}>{(['min','max'] as const).map(key=><label key={key}>{key==='min'?(es?'Desde':'From'):(es?'Hasta':'To')}<input type="number" name={key+'.'+f.attributeId} step="any" placeholder={String(f[key]??'')} value={v&&typeof v==='object'&&!Array.isArray(v)?v[key]??'':''} onChange={e=>{const range=v&&typeof v==='object'&&!Array.isArray(v)?{...v}:{};if(e.target.value==='')delete range[key];else range[key]=Number(e.target.value);update(f.attributeId,Object.keys(range).length?range:undefined);}}/></label>)}</div>}</fieldset>;})}
 <Button type="submit">{es?'Aplicar atributos':'Apply attributes'}</Button>
 {values.length>0&&<Button type="button" variant="outline" onClick={()=>setValues([])}>{es?'Limpiar selección':'Clear selection'}</Button>}
 </Form></details>;
}
