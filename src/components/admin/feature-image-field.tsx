'use client';
import { ImageField } from './media-library';
import { Button } from '@/components/ui/button';

export function FeatureImageField({id,value,locale,disabled,onChange}:{id:string;value:string;locale:'es'|'en';disabled:boolean;onChange:(url:string)=>void}){
 return <div><p className="management-help">{locale==='es'?'Sube tu icono en PNG, WebP o JPG (máximo 4 MB). Recomendamos fondo transparente. Se usará en lugar del icono de la biblioteca.':'Upload your PNG, WebP or JPG icon (up to 4 MB). A transparent background is recommended. It will replace the built-in icon.'}</p>
  <ImageField id={id} value={value} locale={locale} disabled={disabled} onChange={onChange} libraryFolder="icons" allowLink={false}/>
  {value&&<Button id={id+'-remove'} type="button" variant="outline" disabled={disabled} onClick={()=>onChange('')}>{locale==='es'?'Quitar icono personalizado':'Remove custom icon'}</Button>}
 </div>;
}
