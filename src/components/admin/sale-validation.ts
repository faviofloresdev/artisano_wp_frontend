export type SaleIssue={id:string;label:string;message:string};
export function validateSaleForm({customerId,customer,customers,offers,lines,channel}:{customerId:string;customer:Record<string,any>;customers:{id:string;address:Record<string,any>}[];offers:{variantId:string;availableQuantity:number}[];lines:{variantId:string;quantity:number}[];channel:string},locale:'es'|'en'):SaleIssue[]{
 const es=locale==='es',issues:SaleIssue[]=[],existing=customers.find(c=>c.id===customerId),address=customerId?existing?.address:customer;
 const labels:Record<string,string>={name:es?'Nombre completo':'Full name',email:es?'Correo':'Email',phone:es?'Tel\u00e9fono':'Phone',street:es?'Direcci\u00f3n':'Street address',line2:es?'Apartamento':'Apartment',city:es?'Ciudad':'City',postalCode:'ZIP',state:es?'Estado':'State',country:es?'Pa\u00eds':'Country'};
 const add=(id:string,label:string,message:string)=>issues.push({id,label,message});
 const addr=(key:string,message:string)=>add(customerId?'sale-customer':'sale-'+key,(customerId?(es?'Cliente seleccionado - ':'Selected customer - '):'')+labels[key],message+(customerId?(es?' Corrige este dato en Clientes y actualiza los pedidos.':' Correct this value in Customers and refresh orders.') :''));
 if(customerId&&!existing)add('sale-customer',es?'Cliente':'Customer',es?'Este cliente ya no est\u00e1 disponible. Actualiza los pedidos y vuelve a seleccionarlo.':'This customer is no longer available. Refresh orders and select them again.');
 if(existing&&!address)add('sale-customer',es?'Cliente seleccionado':'Selected customer',es?'Este cliente no tiene una direcci\u00f3n registrada. Compl\u00e9tala en Clientes y actualiza los pedidos.':'This customer has no saved address. Complete it in Customers and refresh orders.');
 if(address){
  for(const key of ['name','email','street','city'])if(typeof address[key]!=='string'||!address[key].trim())addr(key,es?'Completa este campo.':'Complete this field.');else if(address[key].length>200||/[\x00-\x1f]/.test(address[key]))addr(key,es?'Usa hasta 200 caracteres, sin saltos de l\u00ednea ni caracteres de control.':'Use up to 200 characters, without line breaks or control characters.');
  for(const key of ['phone','line2'])if(typeof address[key]!=='string'||address[key].length>120||/[\x00-\x1f]/.test(address[key]))addr(key,es?'Usa hasta 120 caracteres, sin saltos de l\u00ednea ni caracteres de control.':'Use up to 120 characters, without line breaks or control characters.');
  if(typeof address.email==='string'&&address.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email))addr('email',es?'Ingresa un correo completo, por ejemplo nombre@dominio.com, sin espacios.':'Enter a complete email, such as name@example.com, without spaces.');
  if(typeof address.postalCode!=='string'||!/^\d{5}$/.test(address.postalCode))addr('postalCode',es?'Ingresa exactamente 5 d\u00edgitos, por ejemplo 33101.':'Enter exactly 5 digits, such as 33101.');
  if(address.state!=='FL')addr('state',es?'La direcci\u00f3n de entrega debe estar en Florida (FL).':'The delivery address must be in Florida (FL).');
  if(address.country!=='US')addr('country',es?'El pa\u00eds de entrega debe ser Estados Unidos (US).':'The delivery country must be United States (US).');
 }
 if(!['admin','whatsapp','instagram','other'].includes(channel))add('sale-channel',es?'Canal':'Channel',es?'Selecciona un canal de la lista.':'Select a channel from the list.');
 if(!lines.length)add('sale-add-product',es?'Productos':'Products',es?'Agrega al menos un producto a la venta.':'Add at least one product to the sale.');
 if(lines.length>20)add('sale-add-product',es?'Productos':'Products',es?'Se permiten hasta 20 presentaciones por venta.':'Up to 20 variants are allowed per sale.');
 const seen=new Set<string>();lines.forEach((line,index)=>{
  const label=(es?'Producto ':'Product ')+(index+1),offer=offers.find(o=>o.variantId===line.variantId);
  if(!line.variantId||!offer)add('sale-product-'+index,label,es?'Selecciona una presentaci\u00f3n disponible de la lista.':'Select an available variant from the list.');
  else if(seen.has(line.variantId))add('sale-product-'+index,label,es?'Esta presentaci\u00f3n ya est\u00e1 agregada. Ajusta su cantidad en la otra fila.':'This variant has already been added. Adjust its quantity in the other row.');
  seen.add(line.variantId);
  if(!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>99)add('sale-quantity-'+index,label+(es?' - Cantidad':' - Quantity'),es?'Ingresa una cantidad entera entre 1 y 99.':'Enter a whole quantity between 1 and 99.');
  else if(offer&&line.quantity>offer.availableQuantity)add('sale-quantity-'+index,label+(es?' - Cantidad':' - Quantity'),es?`Hay ${offer.availableQuantity} empaques disponibles. Reduce la cantidad o quita el producto.`:`There are ${offer.availableQuantity} packs available. Reduce the quantity or remove the product.`);
 });return issues;
}
