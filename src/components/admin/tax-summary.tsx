export function TaxSummary({values,locale,products}:{values:Record<string,any>;locale:'es'|'en';products:{id:string;label:string}[]}){
 const es=locale==='es',rate=typeof values.rateBps==='number'?new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(values.rateBps/100)+'%':'—';
 return <aside className="tax-summary" data-tax-summary aria-live="polite"><span className="tax-summary-label">{es?'Tasa configurada':'Configured rate'}</span><strong>{rate}</strong><dl>
  <div><dt>{es?'Zona':'Area'}</dt><dd>{values.postalCode?`Florida · ${values.postalCode}`:(es?'Todo Florida':'All Florida')}</dd></div>
  <div><dt>{es?'Productos':'Products'}</dt><dd>{values.productId?products.find(p=>p.id===values.productId)?.label||'—':es?'Todos los productos':'All products'}</dd></div>
  <div><dt>{es?'Impuesto al envío':'Tax on shipping'}</dt><dd>{values.shippingTaxable?(es?'Sí':'Yes'):'No'}</dd></div>
 </dl><p>{es?'Se aplica a nuevas cotizaciones. Los pedidos existentes conservan sus impuestos.':'Applies to new quotes. Existing orders keep their taxes.'}</p>
 {values.active===false&&<p>{es?'Impuesto inactivo: no se aplicará a nuevas compras.':'Inactive tax: not applied to new purchases.'}</p>}
 </aside>;
}
