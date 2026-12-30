import styles from './shipping-rules-help.module.css';

export function ShippingRulesGuide({locale}:{locale:'es'|'en'}){
 const es=locale==='es';
 return <aside className={styles.guide} data-shipping-guide>
  <div><span className={styles.eyebrow}>{es?'Envío compartido':'Shared shipping cost'}</span><h2>{es?'Define cuánto cubre ARTISANO.':'Choose how much ARTISANO covers.'}</h2><p>{es?'Del costo del envío y embalaje se descuenta el aporte de ARTISANO. El comprador paga la diferencia. Los pedidos existentes conservan sus importes.':'ARTISANO’s contribution is deducted from shipping and packaging costs. The buyer pays the difference. Existing orders keep their amounts.'}</p><p className={styles.taxNote}>{es?'Completa también el módulo Impuestos para cotizar la compra.':'Also configure Taxes to calculate checkout totals.'}</p></div>
  <ol>{(es?[
   ['Indica el costo','Desactiva Cotizar con UPS / USPS para continuar con una tarifa fija o con el envío incluido. Ingresa el importe y guarda los cambios.'],
   ['Define el aporte de ARTISANO','Ingresa un monto fijo o un porcentaje, por ejemplo 30%. También puedes incluir todo el envío.'],
   ['Selecciona los productos','En Presentaciones y precios, asigna esta configuración y publica los cambios.'],
  ]:[
   ['Set the cost','Switch off Get UPS / USPS rates to continue with a fixed fee or included shipping. Enter the amount and save changes.'],
   ['Set ARTISANO’s contribution','Enter a fixed amount or a percentage, such as 30%. You can also cover all shipping costs.'],
   ['Select the products','In Variants and prices, assign these shipping settings and publish your changes.'],
  ]).map(([title,description],i)=><li key={title}><span aria-hidden="true">{i+1}</span><div><strong>{title}</strong><p>{description}</p></div></li>)}</ol>
 </aside>;
}

export function ShippingRulePreview({values,locale}:{values:Record<string,any>;locale:'es'|'en'}){
 const es=locale==='es',fixed=values.mode==='fixed',included=values.mode==='included',money=(v:number)=>new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(v/100);
 const ready=[values.feeMinor,values.packagingMinor??0,values.subsidyMinor??0].every(v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0);
 const base=(values.feeMinor||0)+(values.packagingMinor||0),contribution=Math.min(base,values.subsidyType==='percentage'?Math.round(base*(values.subsidyBps||0)/10000):(values.subsidyMinor||0)),cost=Math.max(0,base-contribution);
 return <aside className={styles.preview} data-shipping-preview aria-live="polite">
  <div><span className={styles.eyebrow}>{es?'Paga el comprador':'Buyer pays'}</span><strong className={styles.total}>{included?money(0):fixed&&ready?money(cost):fixed?'—':es?'Pendiente de cotizar':'Awaiting a rate'}</strong>
  {fixed&&<dl className={styles.breakdown}>
   <div><dt>{es?'Costo del envío':'Shipping cost'}</dt><dd>{typeof values.feeMinor==='number'?money(values.feeMinor):'—'}</dd></div>
   <div><dt>{es?'Embalaje':'Packaging'}</dt><dd>{money(values.packagingMinor||0)}</dd></div>
   <div><dt>{es?'ARTISANO cubre':'ARTISANO covers'}</dt><dd>−{money(contribution)}</dd></div>
  </dl>}
  {included&&<p>{es?'ARTISANO cubre todo el envío y el embalaje. El comprador no paga envío.':'ARTISANO covers all shipping and packaging. The buyer pays no shipping charge.'}</p>}
  {!fixed&&!included&&<p role="status">{es?'Consulta UPS / USPS habilitados en el backend. Cada empaque comprado se cotiza como un paquete independiente, con las medidas y el peso de envío de la presentación, incluido el refrigerante.':'Queries UPS / USPS enabled on the backend. Each purchased pack is a separate parcel, using the variant’s outer dimensions and shipping weight, including refrigerant.'}</p>}
  </div>
  {values.mode!=='carrier'&&values.carrier!=='pending'&&<p>{es?'El transportista seleccionado se utiliza para las etiquetas automáticas. No modifica el cargo al comprador definido aquí.':'The selected carrier is used for automatic labels. It does not change the buyer’s shipping charge set here.'}</p>}
  {values.mode==='carrier'&&<p>{es?'ARTISANO cubrirá ':'ARTISANO will cover '}{values.subsidyType==='percentage'?`${(values.subsidyBps||0)/100}%`:money(values.subsidyMinor||0)}{es?' del costo de envío y embalaje. El comprador pagará la diferencia al obtener la tarifa.':' of shipping and packaging. The buyer pays the difference once a rate is available.'}</p>}
  <p className={styles.chargeNote}>{es?'Se aplica una vez por pedido a las presentaciones que comparten esta configuración. Si usas configuraciones distintas, sus cargos se suman. Impuestos por separado.':'Applied once per order to variants sharing these settings. Charges from different shipping configurations are added. Taxes calculated separately.'}</p>
  {values.active===false&&<p className={styles.inactive}>{es?'Configuración inactiva: no se utiliza para nuevas entregas.':'Inactive settings: unavailable for new shipping calculations.'}</p>}
 </aside>;
}

export function visibleShippingField(field:string,mode:string,subsidyType?:string){
 if(field==='carrier'&&mode!=='carrier')return false;
 if(mode==='included')return !['feeMinor','packagingMinor','subsidyType','subsidyMinor','subsidyBps'].includes(field);
 if(field==='subsidyMinor'&&subsidyType==='percentage'||field==='subsidyBps'&&subsidyType!=='percentage')return false;
 if(mode==='fixed')return true;
 return field!=='feeMinor';
}
