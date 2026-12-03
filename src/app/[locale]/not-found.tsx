import Link from 'next/link';
export default function NotFound() {
  return <section className="site-container section-pad empty-state"><h1>Página no disponible<br /><span lang="en">Page not available</span></h1><p><Link href="/" className="text-link">Elegir idioma / Choose language</Link></p></section>;
}
