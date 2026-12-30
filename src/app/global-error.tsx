'use client';
import {ErrorDocument} from '@/components/site/service-state';
import './globals.css';
export default function GlobalError({reset}:{error:Error&{digest?:string};reset:()=>void}){return <html lang="es"><head><meta name="robots" content="noindex,nofollow"/><title>Problema técnico · ARTISANO</title></head><body><ErrorDocument kind="unexpected" reset={reset}/></body></html>;}
