import {usStates} from '@/lib/us-states';
export type StoreIssue={index:number;field:string;message:string};
export function storeIssues(items:Record<string,any>[],locale:'es'|'en',publish=false,fields:{name:string;maxLength:number}[]=[]):StoreIssue[]{
 const es=locale==='es',issues:StoreIssue[]=[],codes=new Map<string,number>();
 const add=(index:number,field:string,esText:string,enText:string)=>{if(!issues.some(i=>i.index===index&&i.field===field))issues.push({index,field,message:es?esText:enText});};
 items.forEach((item,index)=>{
  if(item.code){
   if(!/^[a-z0-9][a-z0-9_-]{1,49}$/.test(item.code))add(index,'code','Usa entre 2 y 50 caracteres: min\u00fasculas, n\u00fameros, guiones o guiones bajos, sin espacios.','Use 2 to 50 characters: lowercase letters, numbers, hyphens or underscores, without spaces.');
   if(codes.has(item.code)){const other=codes.get(item.code)!;add(index,'code',`Este c\u00f3digo ya lo usa el local \"${items[other].title||other+1}\". Ingresa uno diferente.`,`This code is already used by location "${items[other].title||other+1}". Enter a different code.`);}else codes.set(item.code,index);
  }
  if(item.state&&!usStates.some(([code])=>code===item.state))add(index,'state','Selecciona un estado de la lista.','Select a state from the list.');
  if(item.postalCode&&!/^\d{5}$/.test(item.postalCode))add(index,'postalCode','Ingresa un c\u00f3digo postal de exactamente 5 d\u00edgitos.','Enter a ZIP code with exactly 5 digits.');
  if(item.phone&&!/^[+0-9(). -]{7,30}$/.test(item.phone))add(index,'phone','Ingresa entre 7 y 30 caracteres: n\u00fameros, +, par\u00e9ntesis, puntos, espacios o guiones.','Use 7 to 30 characters: digits, +, parentheses, periods, spaces or hyphens.');
  if(!!item.latitude!==!!item.longitude){const missing=item.latitude?'longitude':'latitude';add(index,missing,`Completa la ${missing==='latitude'?'latitud':'longitud'} o borra ambas coordenadas.`,`Enter the ${missing} or clear both coordinates.`);}
  for(const [field,limit] of [['latitude',90],['longitude',180]] as const)if(item[field]&&(!/^-?\d{1,3}(\.\d{1,8})?$/.test(item[field])||Math.abs(Number(item[field]))>limit))add(index,field,`Ingresa un valor entre -${limit} y ${limit}, con punto decimal y hasta 8 decimales.`,`Enter a value between -${limit} and ${limit}, with a decimal point and up to 8 decimal places.`);
  for(const f of fields)if(f.maxLength>0&&typeof item[f.name]==='string'&&item[f.name].length>f.maxLength)add(index,f.name,`Usa como m\u00e1ximo ${f.maxLength} caracteres.`,`Use at most ${f.maxLength} characters.`);
  if(publish){for(const field of ['code','title','address','city','state','postalCode'])if(!item[field]?.trim())add(index,field,'Completa este campo antes de publicar.','Complete this field before publishing.');if(!item.approvedForPublication)add(index,'approvedForPublication','Verifica la direcci\u00f3n y marca su aprobaci\u00f3n antes de publicar.','Verify the address and approve it before publishing.');}
 });return issues;
}
