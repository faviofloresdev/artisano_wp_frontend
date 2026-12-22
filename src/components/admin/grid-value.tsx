type Field={type:string;source?:string;name:string};
export function GridValue({value,field,options,locale,translate}:{value:unknown;field:Field;options:Record<string,{id:string;label:string}[]>;locale:'es'|'en';translate:(v:string)=>string}){
 if(value===null||value===undefined||value==='')return <span className="grid-empty">—</span>;
 if(['plan-items','subscription-items'].includes(field.type)&&Array.isArray(value))return <span>{value.length} {locale==='es'?'presentaciones':'variants'}</span>;
 if(field.type==='checkbox'||typeof value==='boolean')return <span>{value?(locale==='es'?'Sí':'Yes'):'No'}</span>;
 if(field.type==='money'&&typeof value==='number')return <span>{new Intl.NumberFormat(locale==='es'?'es-US':'en-US',{style:'currency',currency:'USD'}).format(value/100)}</span>;
 if(field.type==='percent'&&typeof value==='number')return <span>{new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(value/100)}%</span>;
 if(field.type==='image')return typeof value==='string'&&value.startsWith('/images/library/')?<img className="grid-thumbnail" src={value} alt="" width={40} height={40}/>:<span>{locale==='es'?'Imagen configurada':'Image configured'}</span>;
 if(field.type==='relation')return <span>{options[field.source||'']?.find(o=>o.id===value)?.label||'—'}</span>;
 if(Array.isArray(value)){const labels=value.map(item=>typeof item==='string'?(options[field.source||'']?.find(o=>o.id===item)?.label||translate(item)):item&&typeof item==='object'?String(item[locale==='es'?'labelEs':'labelEn']||item.code||''):'').filter(Boolean);return <span className="grid-value-text" title={labels.join(', ')}>{labels.length?labels.join(', '):`${value.length} ${locale==='es'?'elementos':'items'}`}</span>;}
 const text=typeof value==='object'?'—':translate(String(value));
 return <span className="grid-value-text" title={text}>{text}</span>;
}
