export type StoreProduct={id:string;name:string;slug:string};
export type ContentItem = { title?: string; subtitle?: string; text?: string; author?: string; url?: string; imageUrl?: string; imageAlt?: string;code?:string;address?:string;city?:string;state?:string;postalCode?:string;hours?:string;phone?:string;latitude?:string;longitude?:string;isSample?:boolean;retailerCode?:string;products?:StoreProduct[] };
export type ContentSection = { enabled: boolean; title?: string; eyebrow?: string; text?: string; primaryLabel?: string; primaryHref?: string; secondaryLabel?: string; secondaryHref?: string; imageUrl?: string; imageAlt?: string; secondImageUrl?: string; secondImageAlt?: string; items?: ContentItem[] };
export type RetailChain={id:string;code:string;name:string;logoUrl:string;logoAlt:string;comingSoon:boolean};
export type WebContent = { data: Record<string, ContentSection>; managedKeys: string[];retailers?:RetailChain[];storeProducts?:StoreProduct[];unavailable?:boolean };
export function contentSlot(content: WebContent | undefined, key: string): ContentSection | null | undefined {
  const slot = content?.data[key];
  return slot ? slot.enabled === false ? null : slot : content?.managedKeys.includes(key) ? null : undefined;
}
export function contentText(section: ContentSection | undefined | null, field: keyof ContentSection, fallback: string): string {
  const value = section?.[field];return typeof value === 'string' ? value : fallback;
}
