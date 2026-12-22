import Image from 'next/image';

// Original packaging supplied in the existing coming-soon project; no product data inferred.
export function FoodArt({ kind = 'both', className = '' }: { kind?: 'arepa' | 'empanada' | 'both'; className?: string }) {
  return <div className={`product-art product-art--${kind} ${className}`} aria-hidden="true">
    {kind !== 'empanada' && <Image src="/images/products/arepa-queso.png" alt="" width={1340} height={1160} sizes="(max-width: 600px) 48vw, 32vw" priority={kind === 'both'} />}
    {kind !== 'arepa' && <Image src="/images/products/empanada-pollo.png" alt="" width={1125} height={1407} sizes="(max-width: 600px) 48vw, 25vw" priority={kind === 'both'} />}
  </div>;
}
