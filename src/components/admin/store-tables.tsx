import {Button} from '@/components/ui/button';
import {ColumnGrid} from './column-grid';
type Store=Record<string,any>;
export function StoreTables({items,retailers,selected,locale,disabled,canEdit,onSelect,onEdit,onAdd}:{items:Store[];retailers:{value:string;label:string}[];selected:string|null;locale:'es'|'en';disabled:boolean;canEdit:boolean;onSelect:(id:string|null)=>void;onEdit:(index:number)=>void;onAdd:()=>void}){
 const es=locale==='es',unassigned=items.some(i=>!retailers.some(r=>r.value===i.retailer)),chains=[...retailers,...(unassigned?[{value:'__unassigned',label:es?'Sin tienda vigente':'No current retailer'}]:[])];
 const belongs=(item:Store,id:string)=>id==='__unassigned'?!retailers.some(r=>r.value===item.retailer):item.retailer===id;
 const chain=chains.find(r=>r.value===selected),rows:(Store&{index:number})[]=items.map((item,index)=>({...item,index})).filter(i=>selected!==null&&belongs(i,selected));
 return <div className="store-tables" data-store-tables>
  <div className="store-table-heading"><div><h2>{selected===null?(es?'Tiendas y sus locales':'Retailers and their locations'):chain?.label}</h2><p>{selected===null?(es?'Selecciona una tienda para administrar sus locales.':'Choose a retailer to manage its locations.'):(es?'Los nuevos locales se asignan directamente a esta tienda.':'New locations are assigned directly to this retailer.')}</p></div>{selected!==null&&<><Button type="button" variant="outline" disabled={disabled} onClick={()=>onSelect(null)}>{es?'Volver a tiendas':'Back to retailers'}</Button><Button type="button" disabled={disabled||!canEdit||selected==='__unassigned'||items.length>=100} onClick={onAdd}>{es?'Agregar local':'Add location'}</Button></>}</div>
  {selected===null?<ColumnGrid resource="retailer-locations" locale={locale} defaults={['name','count']} rowKey={r=>r.value} rows={chains} columns={[
   {id:'name',label:es?'Tienda':'Retailer',render:r=><strong>{r.label}</strong>},
   {id:'count',label:es?'Locales':'Locations',render:r=>items.filter(i=>belongs(i,r.value)).length},
   {id:'actions',label:es?'Acciones':'Actions',fixed:true,render:r=><Button type="button" variant="outline" disabled={disabled} onClick={()=>onSelect(r.value)}>{es?'Ver locales':'View locations'}</Button>},
  ]}/>:<ColumnGrid resource="locations-by-retailer" locale={locale} defaults={['name','address','products','status']} rowKey={r=>String(r.index)} rows={rows} columns={[
   {id:'name',label:es?'Local':'Location',render:r=><strong>{r.title||(es?'Sin nombre':'Untitled')}</strong>},
   {id:'address',label:es?'Direcci\u00f3n':'Address',render:r=><span>{r.address}<small>{[r.city,r.state,r.postalCode].filter(Boolean).join(', ')}</small></span>},
   {id:'products',label:es?'Productos':'Products',render:r=>(r.products||[]).length},
   {id:'status',label:es?'Estado':'Status',render:r=><span className="workspace-badge">{r.enabled===false?(es?'Oculto':'Hidden'):!r.approvedForPublication?(es?'Por verificar':'Needs verification'):(es?'Habilitado':'Enabled')}</span>},
   {id:'actions',label:es?'Acciones':'Actions',fixed:true,render:r=><Button type="button" variant="outline" disabled={disabled} onClick={()=>onEdit(r.index)}>{canEdit?(es?'Editar':'Edit'):(es?'Consultar':'View')}</Button>},
  ]}/>}
  {selected!==null&&!rows.length&&<p className="store-table-empty">{es?'Esta tienda todav\u00eda no tiene locales. Agrega el primero.':'This retailer has no locations yet. Add the first one.'}</p>}
  {selected===null&&!chains.length&&<p className="store-table-empty">{es?'Crea primero una tienda en Tiendas y cadenas.':'Create a retailer in Retailers first.'}</p>}
 </div>;
}
