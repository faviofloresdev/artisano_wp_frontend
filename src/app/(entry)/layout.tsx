import '../globals.css';
export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return <html className="overflow-x-clip" lang="en"><body className="overflow-x-clip">{children}</body></html>;
}
