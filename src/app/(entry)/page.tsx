import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { browserLocale } from '@/lib/browser-locale';

export default async function EntryPage() {
  const requestHeaders = await headers();
  redirect(`/${browserLocale(requestHeaders.get('accept-language'))}`);
}
