import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/routes';
import styles from './purchase.module.css';

export function PurchaseLegalNotice({locale}:{locale:Locale}){
 const es=locale==='es';
 return <p className={styles.legalNotice} data-purchase-legal>
  {es?'Antes de pagar, revisa los ':'Before paying, review the '}
  <Link href={href(locale,'terms')} target="_blank" rel="noopener noreferrer">{es?'Términos y condiciones':'Terms and conditions'}</Link>
  {es?', las condiciones de ':', the '}
  <Link href={href(locale,'shipping')} target="_blank" rel="noopener noreferrer">{es?'envío, cancelación y devoluciones':'shipping, cancellation and return conditions'}</Link>
  {es?' y la ':' and the '}
  <Link href={href(locale,'privacy')} target="_blank" rel="noopener noreferrer">{es?'Política de privacidad':'Privacy policy'}</Link>.
  {' '}{es?'Comprar no te suscribe al newsletter.':'Purchasing does not subscribe you to the newsletter.'}
 </p>;
}
