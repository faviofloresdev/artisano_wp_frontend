'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function SetupKey({ value, locale }: { value: string; locale: 'es' | 'en' }) {
 const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
 const es = locale === 'es';
 return <div>
  <code className="admin-setup-key">{value}</code>
  <Button type="button" variant="outline" onClick={async () => {
   try { await navigator.clipboard.writeText(value); setStatus('copied'); }
   catch { setStatus('failed'); }
  }}>{es ? 'Copiar clave' : 'Copy key'}</Button>
  <p role="status" aria-live="polite" className="admin-help">
   {status === 'copied' ? (es ? 'Clave copiada.' : 'Key copied.') : status === 'failed' ? (es ? 'No se pudo copiar. Selecciona la clave y cópiala manualmente.' : 'Could not copy. Select the key and copy it manually.') : ''}
  </p>
 </div>;
}
