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
  const seo:Partial<Record<typeof section,{es:[string,string];en:[string,string]}>>={
    catering:{es:['Catering y Bandejas para Eventos | Artisano Bites','Bandejas mixtas, de empanadas y de mini arepas para compartir. Elige 50, 100 o 150 unidades y consulta tu pedido con ARTISANO.'],en:['Catering & Party Trays | Artisano Bites','Combo, empanada and mini arepa party trays. Choose 50, 100 or 150 pieces and contact ARTISANO to arrange your order.']},
    shop:{es:['Arepas y empanadas colombianas | Artisano Bites','Explora nuestras arepas y empanadas colombianas. Consulta presentaciones, ingredientes y preparación de cada producto.'],en:['Colombian Arepas & Empanadas | Artisano Bites','Explore our Colombian arepas and empanadas. See pack options, ingredients, and cooking details for each product.']},
    stores:{es:['Dónde comprar Artisano Bites en Florida','Encuentra puntos de venta de Artisano Bites en Florida. Consulta direcciones y confirma con la tienda la disponibilidad del producto que buscas.'],en:['Where to Buy Artisano Bites in Florida','Find Artisano Bites retail locations in Florida. See addresses and check product availability with the store before visiting.']},
    about:{es:['Nuestra historia | Artisano Bites','Conoce la historia de Artisano Bites: latinos que llegaron buscando un futuro mejor y hoy comparten arepas y empanadas colombianas en Florida.'],en:['Our Story | Artisano Bites','Meet Artisano Bites: Latinos who came seeking a better future and now share Colombian arepas and empanadas in Florida.']},
    ingredients:{es:['Ingredientes de nuestras arepas y empanadas | Artisano Bites','Consulta los ingredientes de las arepas y empanadas Artisano Bites. Revisa la composición y los alérgenos de cada presentación.'],en:['Arepa & Empanada Ingredients | Artisano Bites','Explore the ingredients in Artisano Bites arepas and empanadas. Check the full list and allergens for each product.']},
    contact:{es:['Contacto | Artisano Bites','Escríbenos si tienes preguntas sobre las arepas, empanadas o pedidos de Artisano Bites. Encuentra aquí cómo contactarnos.'],en:['Contact | Artisano Bites','Have a question about Artisano Bites arepas, empanadas, or an order? Find out how to contact us.']},
  };
  const pageSeo=seo[section]?.[locale];
  const directory=section==='stores'?contentSlot(await webContent(locale),'stores'):undefined;
  const storesReady=!!directory&&storeLocations(directory.items).some(store=>!store.isSample);
  const contactCms=section==='contact'?await webContent(locale):undefined,contact=contentSlot(contactCms,'contact');
  const contactReady=!!contact?.text?.trim()&&!storeLocations(contentSlot(contactCms,'stores')?.items).some(store=>store.isSample);
  const helpContent=['faq','shipping','privacy','terms'].includes(section)?contentSlot(await webContent(locale),section):undefined;
  const shippingContent=section==='faq'?contentSlot(await webContent(locale),'shipping'):undefined;
  const faqReady=section==='faq'&&[helpContent,shippingContent].some(group=>group?.items?.some(item=>item.title?.trim()&&item.text?.trim()));
  const cateringContent=section==='catering'?contentSlot(await webContent(locale),'catering'):undefined;
  const cateringReady=!!cateringContent;
  const index = (section==='shop'||cateringReady||faqReady||storesReady||contactReady) && Object.keys(search).length===0;
  return { title: pageSeo?.[0]||`${label} · ARTISANO`, description: (section==='catering'?cateringContent?.text:undefined)||pageSeo?.[1]||(section === 'ingredients' ? ingredientPageCopy[locale].intro : section==='contact'?contact?.text||t.contactText:['faq','shipping','privacy','terms'].includes(section)?helpContent?.text:undefined), robots: { index, follow: !['checkout', 'confirmation'].includes(section) },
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
