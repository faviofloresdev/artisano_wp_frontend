'use client';
import {formatUSPhone} from '@/lib/us-phone';

export function PhoneInput({locale}:{locale:'es'|'en'}){
 return <input type="tel" name="phone" inputMode="tel" autoComplete="shipping tel-national" placeholder="(239) 428-6900" maxLength={30} pattern="\([0-9]{3}\) [0-9]{3}-[0-9]{4}" title={locale==='es'?'Ingresa los 10 dígitos del teléfono de Estados Unidos.':'Enter a 10-digit US phone number.'}
  onKeyDown={event=>{const input=event.currentTarget,start=input.selectionStart??0,end=input.selectionEnd??start;if(start!==end)return;
   if(event.key==='Backspace'&&start>0&&!/\d/.test(input.value[start-1])){let pos=start-1;while(pos>=0&&!/\d/.test(input.value[pos]))pos--;if(pos>=0)input.setSelectionRange(pos,pos+1);}
   if(event.key==='Delete'&&start<input.value.length&&!/\d/.test(input.value[start])){let pos=start;while(pos<input.value.length&&!/\d/.test(input.value[pos]))pos++;if(pos<input.value.length)input.setSelectionRange(pos,pos+1);}
  }}
  onChange={event=>{const input=event.currentTarget,raw=input.value,caret=input.selectionStart??raw.length,before=raw.slice(0,caret).replace(/\D/g,'');let count=before.length;
   if(raw.replace(/\D/g,'').length===11&&raw.replace(/\D/g,'').startsWith('1'))count=Math.max(0,count-1);
   input.value=formatUSPhone(raw);let position=0,seen=0;while(position<input.value.length&&seen<count){if(/\d/.test(input.value[position]))seen++;position++;}
   if(!(event.nativeEvent as InputEvent).inputType?.startsWith('delete'))while(position<input.value.length&&!/\d/.test(input.value[position]))position++;
   input.setSelectionRange(position,position);
  }}/>
}
