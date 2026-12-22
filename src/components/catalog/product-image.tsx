'use client';

import Image from 'next/image';
import { useState } from 'react';

export function ProductImage({ src, secondarySrc, name }: { src: string; secondarySrc?: string; name: string }) {
  const [loadedSecondary, setLoadedSecondary] = useState<string>();
  const alternate = secondarySrc && secondarySrc !== src ? secondarySrc : undefined;
  const sizes = '(max-width: 600px) 90vw, (max-width: 1100px) 45vw, 23vw';
  return <div className="product-preview-image" data-alternate-ready={!!alternate && loadedSecondary === alternate}>
    <Image className="product-image-primary keep-motion" src={src} alt={name} unoptimized={src.startsWith('https://')} width={400} height={440} sizes={sizes} />
    {alternate && <Image className="product-image-secondary keep-motion" src={alternate} alt="" aria-hidden="true" unoptimized={alternate.startsWith('https://')} width={400} height={440} sizes={sizes} onLoad={event => {
      if (event.currentTarget.naturalWidth > 0) setLoadedSecondary(alternate);
    }} onError={() => setLoadedSecondary(undefined)} />}
  </div>;
}
