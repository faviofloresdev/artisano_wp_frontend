'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAnalyticsConsent } from './cookie-preferences';
import { trackPage, disableAnalytics } from '@/lib/google-analytics';

export function GoogleAnalytics({ id }: { id: string }) {
 const pathname = usePathname(), allowed = useAnalyticsConsent();
 useEffect(() => { if (allowed) trackPage(id, pathname); else disableAnalytics(id); }, [id, pathname, allowed]);
 useEffect(() => () => disableAnalytics(id), [id]);
 return null;
}
