'use client';
import {useEffect,useState,type ReactNode} from 'react';

export type GridColumn<T>={id:string;label:string;render:(row:T)=>ReactNode;fixed?:boolean};
/** Only column identifiers are stored; records and business values never enter storage. */
export function ColumnGrid<T>({columns,rows,rowKey,defaults,resource,owner,locale}:{columns:GridColumn<T>[];rows:T[];rowKey:(row:T)=>string;defaults:string[];resource:string;owner?:string;locale:'es'|'en'}){
 const [chosen,setChosen]=useState<string[]|null>(null),es=locale==='es';
 const storageKey=owner?`artisano:grid:v1:${owner}:${resource}`:null;
 useEffect(()=>{setChosen(null);if(!storageKey)return;try{const stored=JSON.parse(localStorage.getItem(storageKey)||'null');if(Array.isArray(stored)&&stored.length&&stored.every(id=>typeof id==='string'))setChosen(stored);}catch{/* Private browsing or invalid preferences use the defaults. */}},[storageKey]);
 const selectable=columns.filter(c=>!c.fixed),valid=(chosen||defaults).filter(id=>selectable.some(c=>c.id===id));
 const visible=valid.length?valid:selectable.slice(0,1).map(c=>c.id);
 const active=columns.filter(c=>c.fixed||visible.includes(c.id));
 function change(next:string[]|null){setChosen(next);if(storageKey)try{if(next)localStorage.setItem(storageKey,JSON.stringify(next));else localStorage.removeItem(storageKey);}catch{/* The current view remains usable without storage. */}}
 return <div className="column-grid">
  <div className="column-grid-toolbar"><details className="column-grid-picker" onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus({preventScroll:true});}}}>
   <summary>{es?'Columnas':'Columns'} <span>{visible.length}/{selectable.length}</span></summary>
   <div className="column-grid-options"><p>{es?'Elige las columnas que quieres ver.':'Choose the columns you want to see.'}</p>
    {selectable.map(column=><label key={column.id}><input type="checkbox" checked={visible.includes(column.id)} disabled={visible.length===1&&visible.includes(column.id)} onChange={e=>change(e.target.checked?[...visible,column.id]:visible.filter(id=>id!==column.id))}/>{column.label}</label>)}
    <button type="button" onClick={()=>change(null)}>{es?'Restablecer columnas':'Reset columns'}</button>
   </div>
  </details></div>
  <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr>{active.map(column=><th key={column.id} data-column={column.id} scope="col">{column.label}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={rowKey(row)}>{active.map(column=><td key={column.id} data-column={column.id}>{column.id==='actions'?<div className="grid-row-actions">{column.render(row)}</div>:column.render(row)}</td>)}</tr>)}</tbody></table></div>
 </div>;
}
