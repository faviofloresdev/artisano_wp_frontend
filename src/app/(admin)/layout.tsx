import '../globals.css';
import '../admin-workspace.css';
import '../admin-management.css';
import type { Metadata } from 'next';
import { siteIcons } from '@/lib/site-icons';
export const metadata:Metadata={title:'ARTISANO | Administración',robots:{index:false,follow:false},icons:siteIcons};
export default function AdminLayout({children}:{children:React.ReactNode}) { return <html lang="es" className="overflow-x-clip"><body className="overflow-x-clip">{children}</body></html>; }
