import Image from 'next/image';

export function BrandLogo({ className = '', priority = false, src = '/images/brand/artisano-logo.png', alt = 'ARTISANO · Homemade Bites' }: { className?: string; priority?: boolean; src?: string; alt?: string }) {
  return <Image src={src} alt={alt} unoptimized={src.startsWith('https://')} width={509} height={509} sizes="132px" className={`brand-logo ${className}`} priority={priority} />;
}
