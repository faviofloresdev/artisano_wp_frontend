type Field={name:string;type:string;maxLength?:number;required?:boolean;choices?:string[]};
/** Build a form only: saving still uses the existing permissions, versions and request IDs. */
export function duplicateValues(resource:string,source:Record<string,any>,fields:Field[],locale:'es'|'en',suffix:string){
 const result:Record<string,any>={};
 for(const field of fields)if(field.name in source)result[field.name]=structuredClone(source[field.name]);
 for(const field of fields){const name=field.name,value=result[name];
  if(['code','slug','sku'].includes(name)&&typeof value==='string'){
   const end=name==='sku'?`-COPY-${suffix.toUpperCase()}`:`-copy-${suffix}`;
   result[name]=value.slice(0,Math.max(1,(field.maxLength||80)-end.length))+end;
  }
  if(['name','labelEs','labelEn','filename'].includes(name)&&typeof value==='string'){
   const end=name==='labelEn'||locale==='en'&&name!=='labelEs'?' (copy)':' (copia)';result[name]=value.slice(0,Math.max(0,(field.maxLength||200)-end.length))+end;
  }
 }
 if(Array.isArray(result.options))result.options=result.options.map(({id,...option}:any)=>option);
 if(['customers','newsletter'].includes(resource))result.email='';
 if(resource==='newsletter'){result.status='pending';result.consentReference='';}
 if(resource==='subscriptions'){result.status='pending';result.nextDate='';}
 if(resource==='finances'){result.reference='';result.date='';}
 if(resource==='inventory'){result.delta=0;result.reason='';}
 return result;
}
