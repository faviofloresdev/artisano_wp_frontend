export type FaqGroup={id:string;label:string;title:string;text?:string;items:{title:string;text:string}[]};
export function searchWords(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().split(/\s+/).filter(Boolean);}
export function filterFaq(groups:FaqGroup[],query:string):FaqGroup[]{
 const words=searchWords(query);
 return groups.map(group=>({...group,items:group.items.filter(item=>{const text=searchWords([group.label,group.title,item.title,item.text].join(' ')).join(' ');return words.every(word=>text.includes(word));})})).filter(group=>group.items.length>0);
}
