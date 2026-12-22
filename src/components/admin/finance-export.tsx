'use client';
import {useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {notifyAdmin} from './admin-alerts';

export function FinanceExport({locale,search,includeArchived,disabled,onSessionExpired}:{locale:'es'|'en';search:string;includeArchived:boolean;disabled:boolean;onSessionExpired:()=>void}){
 const[downloading,setDownloading]=useState(false),lock=useRef(false),es=locale==='es';
 async function download(){
  if(lock.current)return;lock.current=true;setDownloading(true);
  try{
   const query=new URLSearchParams({locale,q:search,includeArchived:String(includeArchived)});
   const response=await fetch('/api/staff/manage/finances/export?'+query,{cache:'no-store',signal:AbortSignal.timeout(20000)}),result=await response.json();
   if(response.status===401)onSessionExpired();
   if(!response.ok)throw Error(result.error?.code);
   const data=result.data;if(typeof data?.content!=='string'||!/^artisano-[a-z-]+-\d{4}-\d{2}-\d{2}\.csv$/.test(data.filename))throw Error();
   const url=URL.createObjectURL(new Blob([data.content],{type:'text/csv;charset=utf-8;'})),link=document.createElement('a');
   link.href=url;link.download=data.filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   notifyAdmin(es?`Archivo exportado: ${data.rowCount} movimientos.`:`File exported: ${data.rowCount} entries.`,'success');
  }catch(error){
   const code=error instanceof Error?error.message:'';
   notifyAdmin(code==='FINANCE_EXPORT_TOO_LARGE'?(es?'La exportación supera 10 000 movimientos. Reduce los resultados con el buscador.':'Export exceeds 10,000 entries. Narrow the results using search.'):code==='STAFF_PERMISSION_DENIED'?(es?'No tienes permiso para exportar estos movimientos.':'You do not have permission to export these entries.'):(es?'No se pudo exportar. Puedes volver a intentarlo.':'Could not export. You can try again.'),'error');
  }finally{lock.current=false;setDownloading(false);}
 }
 return <Button type="button" variant="outline" data-finance-export disabled={disabled||downloading} aria-busy={downloading} onClick={()=>void download()}>{downloading?(es?'Exportando…':'Exporting…'):(es?'Exportar CSV':'Export CSV')}</Button>;
}
