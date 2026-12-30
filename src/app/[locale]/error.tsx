'use client';
import {useParams} from 'next/navigation';
import {ServiceState} from '@/components/site/service-state';
export default function PageError({reset}:{error:Error&{digest?:string};reset:()=>void}){const params=useParams<{locale:string}>();return <ServiceState locale={params.locale==='en'?'en':'es'} kind="unexpected" reset={reset}/>;}
