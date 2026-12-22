import type{ComponentProps}from'react';
import{Button}from'@/components/ui/button';

export function RefreshButton({label,className='',...props}:Omit<ComponentProps<typeof Button>,'children'>&{label:string}){
 return <Button {...props} type="button" variant="outline" className={`admin-refresh-button ${className}`} aria-label={label} title={label} data-admin-refresh>
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17"/></svg>
 </Button>;
}
