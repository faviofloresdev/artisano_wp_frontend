import 'server-only';
import { cache } from 'react';
import type { Locale } from './i18n';
import type { WebContent } from './web-content-shared';

export const webContent = cache(async (locale: Locale): Promise<WebContent> => {
  const empty = {data:{},managedKeys:[],unavailable:true};
  const origin = process.env.CMS_URL || process.env.STRAPI_URL;
  if (!origin) return empty;
  try {
    const url = new URL('api/v1/content',origin.endsWith('/')?origin:origin+'/');url.searchParams.set('locale',locale);
    const response = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(4000)});
    if (!response.ok) return empty;
    const value = await response.json();
    if (!value || !value.data || typeof value.data!=='object' || Array.isArray(value.data) || !Array.isArray(value.managedKeys)) return empty;
    return value;
  } catch { return empty; }
});
