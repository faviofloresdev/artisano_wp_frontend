import type {Metadata} from 'next';
import {PasswordRecovery} from '@/components/admin/password-recovery';
export const metadata:Metadata={title:'Definir contraseña | ARTISANO',robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function Page({searchParams}:{searchParams:Promise<{lang?:string}>}){const params=await searchParams;return <PasswordRecovery reset locale={params.lang==='en'?'en':'es'}/>;}
