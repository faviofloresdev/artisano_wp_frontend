import '../globals.css';
import type { Metadata } from 'next';
import { siteIcons } from '@/lib/site-icons';
export const metadata: Metadata = { icons: siteIcons };
export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return <html className="overflow-x-clip" lang="en"><body className="overflow-x-clip">{children}</body></html>;
}
