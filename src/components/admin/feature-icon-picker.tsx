'use client';
import { FeatureIcon } from '@/components/ui/feature-icon';
import { FeatureVisual } from '@/components/ui/feature-visual';
import styles from './feature-icon-picker.module.css';

const names:Record<string,[string,string]>={
 'gluten-free':['Sin gluten','Gluten free'],corn:['Maíz','Corn'],handmade:['Elaboración artesanal','Handmade'],
 leaf:['Hoja','Leaf'],protein:['Proteína','Protein'],frozen:['Congelado','Frozen'],
 'soy-free':['Sin soya','Soy free'],'grain-free':['Sin granos','Grain free'],
};

export function FeatureIconPicker({id,value,choices,locale,label,imageUrl,required,disabled,onChange}:{
 id:string;value:string;choices:string[];locale:'es'|'en';label:string;imageUrl?:string;required?:boolean;disabled:boolean;onChange:(value:string)=>void;
}){
 const es=locale==='es',title=(icon:string)=>names[icon]?.[es?0:1]||icon;
 return <fieldset className={styles.picker} disabled={disabled} aria-describedby={id+'-help'}>
  <legend className="sr-only">{es?'Icono de la característica':'Feature icon'}</legend>
  <p id={id+'-help'} className={styles.help}>{es?'Elige un icono de la biblioteca o sube uno personalizado más abajo.':'Choose a built-in icon or upload a custom one below.'}</p>
  <div className={styles.options}>
   {choices.map((icon,index)=><label key={icon} className={styles.option}>
    <input className={styles.radio} id={index===0?id:`${id}-${icon}`} type="radio" name={id} value={icon} checked={value===icon} required={required} onChange={()=>onChange(icon)}/>
    <span className={styles.tile}><FeatureIcon icon={icon}/><span>{title(icon)}</span><span className={styles.mark} aria-hidden="true">✓</span></span>
   </label>)}
  </div>
  <div className={styles.preview} aria-live="polite" aria-atomic="true">
   {value&&choices.includes(value)?<><FeatureVisual icon={value} imageUrl={imageUrl}/><div><small>{es?'Vista previa en el producto':'Product preview'}</small><strong>{label.trim()||title(value)}</strong></div></>:<p>{es?'Selecciona un icono para ver cómo aparecerá en el producto.':'Select an icon to preview it on the product.'}</p>}
  </div>
 </fieldset>;
}
