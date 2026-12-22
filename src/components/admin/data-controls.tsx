'use client';
import {usStates} from '@/lib/us-states';
import {useState,useEffect,useRef} from 'react';
type Props={error?:string;id:string;name:string;type?:string;value:string;locale?:'es'|'en';disabled?:boolean;required?:boolean;maxLength?:number;pattern?:string;onChange:(value:string)=>void};
/** Keeps string representations for CMS contracts, including ZIP leading zeroes. */
export function AdminScalarField({error,id,name,type='text',value,locale='es',disabled,required,maxLength,pattern,onChange}:Props){
 const [invalid,setInvalid]=useState(false),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{const element=input.current;if(element){element.setCustomValidity('');if(invalid)setInvalid(!element.validity.valid);}},[value,disabled]);
 const es=locale==='es';
 const validationMessage=(text:string)=>{
  if(!text)return es?'Completa este campo.':'Complete this field.';
  if(/postalCode|zipCode/i.test(name))return maxLength===5?(es?'Ingresa un código postal de 5 dígitos o deja el campo vacío.':'Enter a 5-digit ZIP code or leave this field empty.'):(es?'Usa 5 dígitos o el formato 12345-6789.':'Use 5 digits or the format 12345-6789.');
  if(type==='code'&&/[A-Z]/.test(text))return es?'El código no admite mayúsculas. Escríbelo en minúsculas; por ejemplo: sin-gluten.':'Codes cannot contain uppercase letters. Use lowercase; for example: gluten-free.';
  if(type==='code'&&/\s/.test(text))return es?'El código no admite espacios. Separa las palabras con guiones; por ejemplo: sin-gluten.':'Codes cannot contain spaces. Separate words with hyphens; for example: gluten-free.';
  if(type==='code')return es?`Empieza con una letra minúscula y usa solo letras a-z sin tildes, números y guiones${!pattern?' o guiones bajos (_)':''}.`:`Start with a lowercase letter and use only a-z letters, numbers and hyphens${!pattern?' or underscores (_)':''}.`;
  if(type==='slug')return es?'Usa minúsculas, números y guiones entre palabras, sin espacios ni tildes; por ejemplo: arepa-de-queso.':'Use lowercase letters, numbers and hyphens between words, without spaces or accents; for example: cheese-arepa.';
  if(type==='sku')return es?'El SKU debe empezar con una letra mayúscula o número. Usa mayúsculas, números, puntos, guiones o guiones bajos, sin espacios.':'The SKU must start with an uppercase letter or number. Use uppercase letters, numbers, dots, hyphens or underscores, without spaces.';
  return es?'Revisa el valor ingresado.':'Check the entered value.';
 };
 const format=type==='code'?(es?'Empieza con una letra minúscula. Usa letras sin tildes, números y guiones, sin espacios. Ejemplo: colorantes-sin-uso.':'Start with a lowercase letter. Use unaccented letters, numbers and hyphens, without spaces. Example: colorantes-sin-uso.'):
 type==='slug'?(es?'Usa letras minúsculas, números y guiones entre palabras, sin espacios. Ejemplo: arepa-de-queso.':'Use lowercase letters, numbers and hyphens between words, without spaces. Example: cheese-arepa.'):
 type==='sku'?(es?'Usa letras mayúsculas, números, puntos, guiones o guiones bajos, sin espacios.':'Use uppercase letters, numbers, dots, hyphens or underscores, without spaces.'):/postalCode|zipCode/i.test(name)?(es?'Usa un código postal de 5 dígitos.':'Use a 5-digit ZIP code.'):'';
 const formatPattern=pattern||(type==='code'?'[a-z][a-z0-9_\\-]*':type==='slug'?'[a-z0-9]+(-[a-z0-9]+)*':type==='sku'?'[A-Z0-9][A-Z0-9._\\-]*':undefined);
 if(name==='state')return <select id={id} aria-invalid={!!error} aria-describedby={error?id+'-issue':undefined} disabled={disabled} required={required} value={value} onChange={e=>onChange(e.target.value)}><option value="">{locale==='es'?'Seleccionar estado':'Select state'}</option>{usStates.map(([code,label])=><option key={code} value={code}>{label} ({code})</option>)}</select>;
 const telephone=type==='tel'||/phone|telephone/i.test(name),zip=/postalCode|zipCode/i.test(name),coordinate=['latitude','longitude'].includes(name),email=type==='email'||/email$/i.test(name),url=type==='url';
 const inputType=coordinate?'number':telephone?'tel':email?'email':url&&!value.startsWith('/')?'url':'text';
 return <><input ref={input} id={id} type={inputType} inputMode={zip?'numeric':coordinate?'decimal':telephone?'tel':url?'url':undefined} autoComplete={telephone?'tel':email?'email':zip?'postal-code':name==='city'?'address-level2':name==='street'||name==='address'?'address-line1':undefined} step={coordinate?'any':undefined} min={name==='latitude'?-90:name==='longitude'?-180:undefined} max={name==='latitude'?90:name==='longitude'?180:undefined} maxLength={maxLength} pattern={formatPattern||(zip?'[0-9]{5}(-[0-9]{4})?':url?'(/[^\\s]*|https://[^\\s]+)':undefined)} title={format||undefined} aria-invalid={error||format&&invalid?true:undefined} aria-describedby={[error?id+'-issue':'',format?`${id}-format${invalid?' '+id+'-error':''}`:''].filter(Boolean).join(' ')||undefined} value={value} required={required} disabled={disabled} onBlur={e=>{if(format)setInvalid(!e.currentTarget.validity.valid);}} onInvalid={e=>{if(format){setInvalid(true);e.currentTarget.setCustomValidity(validationMessage(e.currentTarget.value));}}} onChange={e=>{e.currentTarget.setCustomValidity('');if(format)setInvalid(!e.currentTarget.validity.valid);onChange(e.target.value);}}/>{format&&<><small className="management-field-hint" id={`${id}-format`}>{format}{type==='code'&&!pattern&&(es?' También se admite el guion bajo (_).':' Underscores (_) are also allowed.')}</small>{invalid&&<span className="management-field-error" id={`${id}-error`} role="alert">{validationMessage(value)}</span>}</>}</>;
}
