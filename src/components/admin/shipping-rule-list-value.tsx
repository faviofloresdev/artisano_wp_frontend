export function ShippingRuleCharge({values,locale}:{values:Record<string,any>;locale:'es'|'en'}){
 const es=locale==='es';
 const money=(v:number)=>new Intl.NumberFormat(es?'es-US':'en-US',{style:'currency',currency:'USD'}).format(v/100),contribution=values.mode==='included'?(es?'ARTISANO cubre todo':'ARTISANO covers all costs'):(es?'ARTISANO aporta ':'ARTISANO contributes ')+(values.subsidyType==='percentage'?`${(values.subsidyBps||0)/100}%`:money(values.subsidyMinor||0));
 if(values.mode==='carrier')return <div className="shipping-list-charge"><span className="shipping-list-rate-pending">{es?'Por cotizar':'Awaiting rate'}</span><small>{contribution}</small></div>;
 const known=values.mode==='included'||values.mode==='fixed'&&typeof values.feeMinor==='number';
 if(!known)return <span>—</span>;
 const amount=values.mode==='included'?0:Math.max(0,values.feeMinor+(values.packagingMinor||0)-(values.subsidyType==='percentage'?Math.round((values.feeMinor+(values.packagingMinor||0))*(values.subsidyBps||0)/10000):(values.subsidyMinor||0)));
 return <div className="shipping-list-charge"><strong>{money(amount)}</strong><small>{contribution}</small></div>;
}
