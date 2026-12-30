'use client';
import {useEffect,useState} from 'react';
import {ServiceState} from '@/components/site/service-state';
import type {Locale} from '@/lib/i18n';
export default function AdminError({reset}:{error:Error&{digest?:string};reset:()=>void}){const[locale,setLocale]=useState<Locale>('es');useEffect(()=>{setLocale(document.documentElement.lang==='en'?'en':'es');},[]);return <main><ServiceState locale={locale} kind="unexpected" reset={reset} admin/></main>;}
