type NamedField={name:string};
type Group={title:[string,string];description?:[string,string];fields:string[]};
const groups:Record<string,Group[]>={
 retailers:[
  {title:['Identidad de la tienda','Retailer identity'],fields:['name','code']},
  {title:['Logotipo','Logo'],fields:['logoUrl','logoAlt']},
  {title:['Visibilidad y orden','Visibility and order'],fields:['active','comingSoon','displayOrder']},
 ],
 stores:[
  {title:['Datos del local','Location details'],fields:['title','code','phone','retailer','hours']},
  {title:['Direcci\u00f3n y mapa','Address and map'],fields:['address','city','state','postalCode','latitude','longitude']},
  {title:['Productos disponibles','Available products'],fields:['products']},
  {title:['Publicaci\u00f3n','Publication'],fields:['enabled','approvedForPublication','isSample']},
 ],
 inventory:[{title:['Movimiento de inventario','Inventory adjustment'],description:['Ingresa empaques: +20 suma veinte; -3 descuenta tres. Indica el motivo: recepción de mercadería o merma.','Enter packs: +20 adds twenty; -3 removes three. Record a reason, such as goods received or damaged stock.'],fields:['variantId','delta','reason']}],
 finances:[
  {title:['Movimiento','Entry'],fields:['direction','name']},
  {title:['Importe y fecha','Amount and date'],fields:['amountMinor','date']},
  {title:['Clasificación y comprobante','Category and receipt'],fields:['category','reference','notes']},
 ],
 taxes:[
  {title:['Identificación','Identification'],fields:['name','active']},
  {title:['Dónde se aplica','Where it applies'],fields:['state','postalCode','productId']},
  {title:['Porcentaje y alcance','Rate and scope'],fields:['rateBps','shippingTaxable','notes']},
 ],
 products:[
  {title:['Información del producto','Product information'],description:['Identifica el producto y elige dónde aparecerá en la tienda.','Identify the product and choose where it appears in the shop.'],fields:['name','code','slug','categoryId','summary','units','displayOrder']},
  {title:['Fotografías','Photography'],description:['Elige imágenes de la biblioteca y añade una descripción accesible.','Choose library images and add an accessible description.'],fields:['galleryUrls','imageAlt','imageUrl','secondaryImageUrl']},
  {title:['Ingredientes y preparación','Ingredients and preparation'],fields:['ingredients','allergens','storage','preparation']},
  {title:['Atributos y características','Attributes and features'],fields:['attributeValues','featureIds']},
  {title:['Visibilidad en buscadores','Search visibility'],fields:['seoTitle','seoDescription','indexable','active']},
 ],
 variants:[
  {title:['Presentación y precio','Variant and price'],fields:['productId','presentationLabelEs','presentationLabelEn','sku','units','priceMinor']},
  {title:['Fotos de la presentación','Presentation photos'],description:['Opcionales. Sin fotos propias se utilizan las del producto. La primera es la principal.','Optional. Product photos are used when no presentation photos are assigned. The first is the main image.'],fields:['galleryUrls','imageAlt']},
  {title:['Peso y embalaje','Weight and packaging'],description:['Cada empaque comprado se cotiza como un paquete independiente. Indica sus medidas exteriores y peso completo, incluidos caja y refrigerante. No uses solo el peso neto del alimento.','Each purchased pack is quoted as a separate parcel. Enter outer dimensions and total packed weight, including the box and refrigerant. Do not use food net weight alone.'],fields:['netWeightGrams','shippingWeightGrams','lengthMillimeters','widthMillimeters','heightMillimeters','shippingRuleId']},
 ],
 'catalog-attributes':[
  {title:['Define el atributo','Define the attribute'],fields:['labelEs','labelEn','code','dataType']},
  {title:['Valores permitidos','Allowed values'],fields:['minimum','maximum','options']},
  {title:['Uso en la tienda','Shop settings'],fields:['filterable','active']},
 ],
 customers:[
  {title:['Datos de contacto','Contact details'],fields:['name','email','phone']},
  {title:['Dirección','Address'],fields:['street','line2','city','state','postalCode']},
 ],
 plans:[
  {title:['1. Oferta del plan','1. Plan offer'],fields:['name','active']},
  {title:['2. Frecuencia compartida','2. Shared frequency'],description:['Todos los productos elegidos por el cliente compartirán esta frecuencia.','All products selected by the customer share this frequency.'],fields:['intervalMonths']},
  {title:['3. Presentaciones y precios','3. Variants and prices'],fields:['items']},
  {title:['4. Inicio de cobro','4. First payment'],fields:['billingStart','firstChargeDate']},
  {title:['5. Cambios y disponibilidad','5. Changes and availability'],fields:['allowPause','allowSkip','changeWindowDays','stockRetryDays']},
 ],
 subscriptions:[{title:['Cliente y plan','Customer and plan'],fields:['customerId','planId']},{title:['Productos y cantidades','Products and quantities'],fields:['items']},{title:['Seguimiento','Tracking'],fields:['status','nextDate','notes']}],
 shipping:[
  {title:['Datos del envío','Shipping details'],fields:['name','mode','carrier','active']},
  {title:['Costo y aporte de ARTISANO','Cost and ARTISANO contribution'],fields:['feeMinor','packagingMinor','subsidyType','subsidyMinor','subsidyBps']},
  {title:['Preparación y observaciones','Preparation and notes'],fields:['refrigerant','notes']},
 ],
};
export function managementFormGroups<T extends NamedField>(resource:string,fields:T[],locale:'es'|'en'){
 const index=locale==='es'?0:1,used=new Set<string>();
 const configured=(groups[resource]||[{title:['Información general','General information'],fields:fields.filter(f=>!['active','notes'].includes(f.name)).map(f=>f.name)}]) as Group[];
 const result=configured.map(g=>{const items=g.fields.flatMap(name=>{const field=fields.find(f=>f.name===name);if(!field)return[];used.add(name);return[field];});return{title:g.title[index],description:g.description?.[index],fields:items};}).filter(g=>g.fields.length);
 const remainder=fields.filter(f=>!used.has(f.name));
 if(remainder.length)result.push({title:locale==='es'?'Estado y observaciones':'Status and notes',description:undefined,fields:remainder});
 return result;
}
