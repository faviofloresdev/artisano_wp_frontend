'use client';
import{useRef,useState}from'react';
import{Button}from'@/components/ui/button';
import{notifyAdmin}from'./admin-alerts';
import type{Locale}from'@/lib/i18n';
import styles from'./email-editor.module.css';

export function EmailTest({locale,language,event,subject,body,disabled,onSessionExpired}:{locale:Locale;language:Locale;event:string;subject:string;body:string;disabled:boolean;onSessionExpired:()=>void}){
 const es=locale==='es',lock=useRef(false),retry=useRef<{signature:string;id:string}|null>(null);
 const[to,setTo]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState('');
 const messages:Record<string,string>={
  EMAIL_SENDER_UNVERIFIED:es?'Resend rechazó el remitente. Configura RESEND_FROM_EMAIL con un dominio propio verificado; no se puede enviar desde Gmail.':'Resend rejected the sender. Set RESEND_FROM_EMAIL to an address on your verified domain; Gmail cannot be used as sender.',
  EMAIL_PROVIDER_AUTH:es?'Resend rechazó las credenciales o el dominio permitido para esta clave.':'Resend rejected the credentials or the domain allowed for this key.',
  EMAIL_TEST_NOT_CONFIGURED:es?'Falta configurar Resend y el remitente en el backend.':'Configure Resend and the sender in the backend.',
  EMAIL_TEST_RATE_LIMIT:es?'Alcanzaste las 5 pruebas permitidas en 10 minutos. Espera antes de enviar otra.':'You reached the limit of 5 tests in 10 minutes. Wait before sending another.',
  EMAIL_TEST_IN_PROGRESS:es?'La prueba todavía está en proceso. Espera y reintenta para consultar el mismo envío.':'The test is still processing. Wait and retry to check the same delivery.',
  EMAIL_PROVIDER_RATE_LIMIT:es?'Resend limitó temporalmente los envíos. Espera y reintenta la misma prueba.':'Resend temporarily limited sending. Wait and retry the same test.',
  EMAIL_TEST_CONFLICT:es?'Esta solicitud cambió. Vuelve a abrir la prueba antes de enviar.':'This request changed. Reopen the test before sending.',
  EMAIL_TEST_EXPIRED:es?'La ventana de reintentos terminó. Inicia una prueba nueva.':'The retry window ended. Start a new test.',
  EMAIL_PROVIDER_REJECTED:es?'Resend rechazó la prueba. Revisa el remitente y el destinatario.':'Resend rejected the test. Check sender and recipient.',
  CONTENT_PERMISSION_DENIED:es?'No tienes permiso para enviar esta prueba.':'You do not have permission to send this test.',
  STAFF_PERMISSION_DENIED:es?'No tienes permiso para enviar esta prueba.':'You do not have permission to send this test.',
 };
 return <section className={styles.testPanel} aria-labelledby="email-test-title" data-email-test>
  <div><h3 id="email-test-title">{es?'Enviar correo de prueba':'Send a test email'}</h3><p>{es?'Envía el borrador actual con datos de ejemplo. No cambia la plantilla activa ni afecta pedidos o clientes.':'Send the current draft with sample data. This does not change the active template or affect orders or customers.'}</p></div>
  <form className={styles.testForm} onSubmit={async e=>{
   e.preventDefault();if(lock.current||disabled)return;lock.current=true;setBusy(true);setResult('');
   const command={locale:language,to:to.trim(),subject,body},signature=JSON.stringify({event,...command});
   if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
   try{const response=await fetch('/api/staff/email-templates/'+event+'/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...command,requestId:retry.current.id}),signal:AbortSignal.timeout(10000)}),data=await response.json();
    if(response.status===401)onSessionExpired();
    if(!response.ok){if(response.status===422)retry.current=null;throw Error(data.error?.code||'UNAVAILABLE');}
    if(data.data?.accepted!==true)throw Error('UNAVAILABLE');
    retry.current=null;const message=es?'Resend aceptó la prueba. Revisa la bandeja de entrada y spam; la aceptación no confirma la entrega.':'Resend accepted the test. Check your inbox and spam; acceptance does not confirm delivery.';setResult(message);notifyAdmin(message,'success');
   }catch(error){const message=messages[error instanceof Error?error.message:'']||(es?'No pudimos confirmar el envío. Reintenta la misma prueba para evitar duplicados.':'We could not confirm delivery. Retry the same test to avoid duplicates.');setResult(message);notifyAdmin(message,'error');}
   finally{lock.current=false;setBusy(false);}
  }}>
   <div className={styles.field}><label htmlFor="email-test-to">{es?'Correo de destino':'Recipient email'}</label><input id="email-test-to" type="email" required maxLength={254} autoComplete="email" value={to} disabled={busy||disabled} onChange={e=>{setTo(e.target.value);setResult('');}} placeholder="nombre@dominio.com"/></div>
   <Button type="submit" disabled={busy||disabled||!subject.trim()||!body.trim()}>{busy?(es?'Enviando…':'Sending…'):(es?'Enviar prueba':'Send test')}</Button>
  </form>
  {result&&<p role="status" aria-live="polite">{result}</p>}
 </section>;
}
