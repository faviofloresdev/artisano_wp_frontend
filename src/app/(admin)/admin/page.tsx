import { AdminPortal } from '@/components/admin/admin-portal';
export const dynamic='force-dynamic';
export default async function AdminPage({searchParams}:{searchParams:Promise<{lang?:string}>}) {
  const query=await searchParams;return <AdminPortal locale={query.lang==='en'?'en':'es'} />;
}
