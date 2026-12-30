import styles from './shipping-mode-field.module.css';

/** Uses the existing shipping modes; switching off also stops automatic labels for this setup. */
export function ShippingModeField({id,mode,locale,disabled,onChange}:{id:string;mode:string;locale:'es'|'en';disabled:boolean;onChange:(mode:string)=>void}){
 const es=locale==='es',automatic=mode==='carrier';
 return <div className={styles.control}>
  <label className={styles.toggle}>
   <input id={`${id}-automatic`} type="checkbox" role="switch" checked={automatic} disabled={disabled} aria-describedby={`${id}-help`} onChange={event=>onChange(event.target.checked?'carrier':'fixed')}/>
   <span>{es?'Cotizar con UPS / USPS':'Get UPS / USPS rates'}</span>
   <strong>{automatic?(es?'Activado':'On'):(es?'Desactivado':'Off')}</strong>
  </label>
  <p id={`${id}-help`}>{automatic?(es?'El checkout consultará al transportista configurado. Requiere una integración habilitada y sus credenciales.':'Checkout requests rates from the selected carrier. An enabled integration and credentials are required.'):(es?'El checkout continuará sin consultar al transportista. Define una tarifa fija o incluye el envío. Guarda los cambios para aplicarlo a nuevas compras.':'Checkout continues without contacting a carrier. Set a fixed fee or include shipping. Save changes to apply this to new purchases.')}</p>
  {!automatic&&<select id={id} value={mode} disabled={disabled} required onChange={event=>onChange(event.target.value)} aria-label={es?'Costo del envío sin transportista':'Shipping cost without carrier'}>
   <option value="fixed">{es?'Tarifa fija':'Fixed fee'}</option>
   <option value="included">{es?'ARTISANO cubre todo el envío':'ARTISANO covers all shipping'}</option>
  </select>}
 </div>;
}
