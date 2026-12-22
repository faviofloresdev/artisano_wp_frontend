// Suggested basket only: customers may select fewer variants or different quantities.
export function suggestedProductsTotal(items:{priceMinor?:number|string;defaultQuantity?:number|string}[]):number|null{
 if(!items.length||items.some(i=>!Number.isSafeInteger(i.priceMinor)||Number(i.priceMinor)<1||!Number.isSafeInteger(i.defaultQuantity??1)||Number(i.defaultQuantity??1)<1))return null;
 return items.reduce((sum,i)=>sum+Number(i.priceMinor)*Number(i.defaultQuantity??1),0);
}
