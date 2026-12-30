import { readConsent } from './cookie-consent';

type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } & Partial<Record<`ga-disable-${string}`, boolean>>;
const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
let configured = '', lastPath = '';
export function analyticsId(value: string | undefined) { return /^G-[A-Z0-9]{5,20}$/.test(value || '') ? value! : ''; }
export function analyticsPath(path: string) {
 const clean = path.split(/[?#]/)[0];
 const match = clean.match(/^\/(es|en)(?:\/([^/]+))?(?:\/([^/]+))?\/?$/);
 if (!match) return '';
 const [,locale,section,slug] = match;
 if (!section) return `/${locale}`;
 const sections = ['tienda','shop','products','compra-local','where-to-buy','nosotros','about','ingredientes','ingredients','contacto','contact','preguntas-frecuentes','faq','catering','privacidad','privacy','terminos-y-condiciones','terms','carrito','cart','checkout','pedido','order'];
 if (!sections.includes(section)) return '';
 return `/${locale}/${section}${slug && ['tienda','shop','products'].includes(section) ? '/product' : ''}`;
}
export function disableAnalytics(id: string) {
 if (typeof window === 'undefined' || !analyticsId(id)) return;
 const browser = window as unknown as AnalyticsWindow;
 browser[`ga-disable-${id}`] = true;
 browser.gtag?.('consent', 'update', denied);
 document.querySelector('script[data-artisano-analytics]')?.remove();
 const parts = location.hostname.split('.');
 for (const entry of document.cookie.split(';')) {
  const name = entry.trim().split('=')[0];
  if (!/^(_ga(?:_|$)|_gid$|_gat)/.test(name)) continue;
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
  for (let i=0;i<parts.length-1;i++) document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${parts.slice(i).join('.')}; SameSite=Lax`;
 }
 configured = ''; lastPath = '';
}
export function trackPage(id: string, pathname: string) {
 if (typeof window === 'undefined' || !analyticsId(id)) return;
 if (readConsent()?.analytics !== true) { disableAnalytics(id); return; }
 const path = analyticsPath(pathname);
 if (!path) return;
 const browser = window as unknown as AnalyticsWindow;
 browser[`ga-disable-${id}`] = false;
 browser.dataLayer ||= [];
 browser.gtag ||= function () { browser.dataLayer!.push(arguments); };
 if (configured !== id) {
  browser.gtag('consent', 'default', denied);
  browser.gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
  browser.gtag('js', new Date());
  browser.gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: `${location.origin}${path}`, page_title: 'ARTISANO', page_referrer: '' });
  const script = document.createElement('script');
  script.async = true; script.dataset.artisanoAnalytics = id;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script); configured = id;
 }
 if (lastPath === path) return;
 browser.gtag('set', { page_location: `${location.origin}${path}`, page_title: 'ARTISANO', page_referrer: lastPath ? `${location.origin}${lastPath}` : '' });
 browser.gtag('event', 'page_view', { page_location: `${location.origin}${path}`, page_title: 'ARTISANO', page_referrer: lastPath ? `${location.origin}${lastPath}` : '' });
 lastPath = path;
}
