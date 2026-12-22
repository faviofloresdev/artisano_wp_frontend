import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { sectionFor, href } from '@/lib/routes';
import { copy } from '@/lib/site-copy';
import { publicSiteUrl } from '@/lib/catalog';
import { ShopPage, type Search } from '@/components/catalog/shop-page';
import { InformationPage } from '@/components/site/information-page';
import { ingredientPageCopy } from '@/lib/ingredients';
import { webContent } from '@/lib/web-content';
import { CartPage } from '@/components/purchase/cart-page';
import { CheckoutPage } from '@/components/purchase/checkout-page';
import { ConfirmationPage } from '@/components/purchase/confirmation-page';
import { StoresPage } from '@/components/site/stores-page';
import {contentSlot} from '@/lib/web-content-shared';
import {storeLocations} from '@/lib/stores';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string; section: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, section: segment } = await params;
  if (!isLocale(locale)) return {};
  const section = sectionFor(locale, segment);
  if (!section) return {};
  const t = copy[locale]; const search = await searchParams; const origin = publicSiteUrl();
  const label = section === 'checkout' ? t.checkoutTitle : section === 'confirmation' ? t.orderTitle : t[section];
  const directory=section==='stores'?contentSlot(await webContent(locale),'stores'):undefined;
  const storesReady=!!directory&&storeLocations(directory.items).some(store=>!store.isSample);
  const contactCms=section==='contact'?await webContent(locale):undefined,contact=contentSlot(contactCms,'contact');
  const contactReady=!!contact?.text?.trim()&&!storeLocations(contentSlot(contactCms,'stores')?.items).some(store=>store.isSample);
  const helpContent=['faq','shipping','privacy','terms'].includes(section)?contentSlot(await webContent(locale),section):undefined;
  const shippingContent=section==='faq'?contentSlot(await webContent(locale),'shipping'):undefined;
  const faqReady=section==='faq'&&[helpContent,shippingContent].some(group=>group?.items?.some(item=>item.title?.trim()&&item.text?.trim()));
  const index = (section==='shop'||faqReady||storesReady||contactReady) && Object.keys(search).length===0;
  return { title: `${label} · ARTISANO`, description: section === 'ingredients' ? ingredientPageCopy[locale].intro : section==='contact'?contact?.text||t.contactText:['faq','shipping','privacy','terms'].includes(section)?helpContent?.text:undefined, robots: { index, follow: !['checkout', 'confirmation'].includes(section) },
    alternates: origin ? { canonical: new URL(href(locale, section), origin).href, languages: { es: new URL(href('es', section), origin).href, en: new URL(href('en', section), origin).href } } : undefined };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale, section: segment } = await params;
  if (!isLocale(locale)) notFound();
  const section = sectionFor(locale, segment);
  if (!section) notFound();
  if(section==='cart')return <CartPage locale={locale}/>;
  if(section==='stores'){const query=await searchParams;return <StoresPage locale={locale} cms={await webContent(locale)} browserKey={process.env.GOOGLE_MAPS_BROWSER_KEY||''} initialProduct={query.product===undefined?'all':typeof query.product==='string'?query.product:'invalid'}/>;}
  if(section==='checkout')return <CheckoutPage locale={locale} testMode={process.env.PURCHASE_TEST_MODE==='true'} mapsKey={process.env.GOOGLE_MAPS_BROWSER_KEY||''}/>;
  if(section==='confirmation'&&process.env.PURCHASE_TEST_MODE==='true'){const query=await searchParams;return <ConfirmationPage locale={locale} id={typeof query.id==='string'?query.id:''}/>;}
  return section === 'shop' ? <ShopPage locale={locale} search={await searchParams} /> : <InformationPage locale={locale} section={section} cms={await webContent(locale)} />;
}
