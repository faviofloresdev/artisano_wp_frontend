import type{ContentItem}from'./web-content-shared';
export type DirectChannel={kind:'phone'|'whatsapp';number:string;href:string};
export function channelKind(title=''):'phone'|'whatsapp'|null{
 const name=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 return name.includes('whatsapp')?'whatsapp':['telefono','phone','telephone'].includes(name)?'phone':null;
}
function phone(value=''){
 const text=value.trim();if(!/^\+[1-9][0-9 ().-]{6,24}$/.test(text))return null;
 const digits=text.replace(/\D/g,'');return digits.length>=8&&digits.length<=15?{digits,display:text}:null;
}
export function directChannel(item:ContentItem):DirectChannel|null{
 const kind=channelKind(item.title);if(!kind)return null;
 const number=phone(item.text);
 if(kind==='phone')return number?{kind,number:number.display,href:'tel:+'+number.digits}:null;
 let fromLink:string|undefined;
 try{const url=new URL(item.url||'');if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port){if(url.hostname==='wa.me'&&/^\/[1-9]\d{7,14}\/?$/.test(url.pathname))fromLink=url.pathname.replaceAll('/','');if(url.hostname==='api.whatsapp.com'&&url.pathname==='/send'&&/^[1-9]\d{7,14}$/.test(url.searchParams.get('phone')||''))fromLink=url.searchParams.get('phone')!;}}catch{/* A number alone is sufficient. */}
 if(number&&fromLink&&number.digits!==fromLink)return null;
 const digits=number?.digits||fromLink;return digits?{kind,number:number?.display||'+'+digits,href:'https://wa.me/'+digits}:null;
}
