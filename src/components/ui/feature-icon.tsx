export function FeatureIcon({icon,size=40}:{icon:string;size?:number}) {
 const paths:Record<string,React.ReactNode>={
  corn:<><path d="M12 21c-4-3-6-7-5-12 2-4 8-4 10 0 1 5-1 9-5 12Z"/><path d="M12 5V2M9 9h6M9 12h6M10 15h4M12 7v11M6 12l-3-2c0 6 3 10 9 11M18 12l3-2c0 6-3 10-9 11"/></>,
  handmade:<><path d="M4 13V9a2 2 0 0 1 4 0v3M8 11V6a2 2 0 0 1 4 0v6M12 11V7a2 2 0 0 1 4 0v6M16 12v-2a2 2 0 0 1 4 0v5c0 4-3 7-7 7H9c-2 0-4-1-5-3l-2-4a2 2 0 0 1 2-3l3 3"/></>,
  frozen:<><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/></>,
  leaf:<><path d="M20 3C8 2 3 8 5 15s14 6 15-12Z"/><path d="M4 21 16 9"/></>,
  protein:<><path d="m4 9 5-5M15 20l5-5M6 7l11 11M2 11l3 3 9-9-3-3M10 22l3-3 3 3 6-6-3-3 3-3"/></>,
  certified:<><path d="M6 3h9l4 4v14H6zM14 3v5h5"/><path d="m9 14 3 3 5-6"/></>,
  'gluten-free':<><circle cx="12" cy="12" r="10"/><path d="M7 17 17 7M10 5v7M10 8 7 6M10 11l3-3M14 14v5M14 16l3-2"/></>,
  'soy-free':<><path d="M18 4C5 4 2 15 7 19c5 4 13-2 11-15Z"/><path d="M6 6 19 19M8 13a2 2 0 1 0 4 0M12 8a2 2 0 1 0 4 0"/></>,
  'grain-free':<><path d="M12 3v18M12 7l-4-3v4l4 3 4-3V4zM12 14l-4-3v4l4 3 4-3v-4zM3 3l18 18"/></>
 };
 return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[icon]||<path d="m4 12 5 5L20 6"/>}</svg>;
}
