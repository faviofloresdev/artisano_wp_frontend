import type{Locale}from'@/lib/i18n';
import type{ContentItem}from'@/lib/web-content-shared';
import{channelKind,directChannel}from'@/lib/contact-channels';
import styles from'./contact-page.module.css';

function ChannelIcon({whatsapp}:{whatsapp:boolean}){
 return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" focusable="false">{whatsapp&&<path d="M20 12a8 8 0 0 1-11.5 7.2L4 20l.8-4.5A8 8 0 1 1 20 12Z"/>}<path d={whatsapp?'M9 8.5c-.8 1.5 2 4.5 3.7 5.7l1.8.5 1-1.7-2-1-1 .7-2-2 .6-.9-1-1.7Z':'M7 3 4 4c-1.3 6 6 14 12 16l3-3-4-3-2 2c-3-1.5-5.5-4-7-7l2-2-1-4Z'}/></svg>;
}
export function ContactChannels({locale,items=[]}:{locale:Locale;items?:ContentItem[]}){
 const es=locale==='es';
 const ordered=[...items].sort((a,b)=>Number(channelKind(b.title)==='whatsapp')-Number(channelKind(a.title)==='whatsapp'));
 return <>{ordered.map((item,index)=>{
  const channel=directChannel(item);
  if(channel){const whatsapp=channel.kind==='whatsapp';return <div className={styles.directChannel} key={index} data-contact-channel={channel.kind}><a className={`${styles.directAction} ${whatsapp?'brand-cta':''}`} href={channel.href} target={whatsapp?'_blank':undefined} rel={whatsapp?'noopener noreferrer':undefined} aria-label={whatsapp?`${es?'Escribir por WhatsApp a':'Message on WhatsApp at'} ${channel.number} (${es?'nueva pestaña':'new tab'})`:`${es?'Llamar al':'Call'} ${channel.number}`}><ChannelIcon whatsapp={whatsapp}/>{whatsapp?'WhatsApp':es?'Llamar':'Call'}</a></div>;}
  if(channelKind(item.title)||(!item.text?.trim()&&!item.url?.trim()))return null;
  return <div key={index} className={styles.contactItem}><h3>{item.title}</h3><p>{item.text}</p>{item.url&&<a href={item.url} className={styles.channelLink}>{es?'Abrir enlace':'Open link'}<span aria-hidden="true">↗</span></a>}</div>;
 })}</>;
}
