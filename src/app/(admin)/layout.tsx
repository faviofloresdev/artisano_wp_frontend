import '../globals.css';
import type { Metadata } from 'next';
export const metadata:Metadata={title:'ARTISANO | Administración',robots:{index:false,follow:false}};
export default function AdminLayout({children}:{children:React.ReactNode}) { return <html lang="es" className="overflow-x-clip"><body className="overflow-x-clip">{children}</body></html>; }
