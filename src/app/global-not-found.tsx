import type {Metadata} from 'next';
import {ErrorDocument} from '@/components/site/service-state';
import './globals.css';
export const metadata:Metadata={title:'Página no encontrada | Page not found · ARTISANO',robots:{index:false,follow:false}};
export default function GlobalNotFound(){return <html lang="es"><body><ErrorDocument kind="not-found"/></body></html>;}
