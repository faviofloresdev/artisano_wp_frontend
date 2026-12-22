import type { Metadata } from 'next';

export const siteIcons: Metadata['icons'] = {
  icon: [
    { url: '/favicon.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
    ...[16, 32, 48].map(size => ({ url: `/images/brand/favicons/favicon-${size}.png`, type: 'image/png', sizes: `${size}x${size}` })),
  ],
  shortcut: '/favicon.ico',
};
