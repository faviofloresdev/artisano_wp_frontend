'use client';
import {useParams} from 'next/navigation';
import {ServiceState,ErrorDocument} from '@/components/site/service-state';
import {isLocale} from '@/lib/i18n';
export default function NotFound(){const params=useParams<{locale:string}>();return isLocale(params.locale)?<ServiceState locale={params.locale} kind="not-found"/>:<ErrorDocument kind="not-found"/>;}
