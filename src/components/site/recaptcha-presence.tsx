'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { prepareContactCaptcha } from '@/lib/recaptcha';

const fields = 'form input:not([type="hidden"]), form textarea, form select';

/** Share one SDK across public pages, including forms rendered after navigation. */
export function RecaptchaPresence({ siteKey }: { siteKey: string }) {
  const pathname = usePathname();
  const [status, setStatus] = useState('idle');
  useEffect(() => {
    if (!siteKey) { setStatus('unavailable'); return; }
    let active = true;
    const prepare = () => {
      setStatus('loading');
      void prepareContactCaptcha(siteKey).then(() => { if (active) setStatus('ready'); }, () => { if (active) setStatus('unavailable'); });
    };
    const observer = new MutationObserver(() => { if (document.querySelector(fields)) { observer.disconnect(); prepare(); } });
    if (document.querySelector(fields)) prepare();
    else observer.observe(document.body, { childList: true, subtree: true });
    // A blocked SDK can retry when the visitor returns to a field.
    const onFocus = (event: FocusEvent) => { if (event.target instanceof Element && event.target.matches(fields)) prepare(); };
    document.addEventListener('focusin', onFocus);
    return () => { active = false; observer.disconnect(); document.removeEventListener('focusin', onFocus); };
  }, [pathname, siteKey]);
  return <span hidden data-recaptcha-presence={status} />;
}
