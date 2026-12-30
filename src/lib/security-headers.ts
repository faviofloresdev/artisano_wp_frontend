export function securityHeaders({development,https,maps=false}:{development:boolean;https:boolean;maps?:boolean}) {
  // Public client navigation can load Maps from any page. Its SDK requires eval;
  // the separate admin document does not. Next hydration still requires inline scripts.
  const policy = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'",
    "form-action 'self' https://checkout.stripe.com",
    `script-src 'self' 'unsafe-inline'${development||maps?" 'unsafe-eval'":''}${maps?' blob: https://www.googletagmanager.com':''} https://js.stripe.com https://challenges.cloudflare.com https://www.instagram.com https://maps.googleapis.com https://maps.gstatic.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:", "media-src 'self' blob: https:",
    `connect-src 'self'${development?' ws://localhost:* ws://127.0.0.1:* ws://[::1]:*':''}${maps?' data: blob: https://www.google-analytics.com https://region1.google-analytics.com':''} https://*.stripe.com https://*.stripe.network https://challenges.cloudflare.com https://*.googleapis.com https://*.gstatic.com https://www.google.com https://*.instagram.com`,
    "frame-src 'self' https://*.stripe.com https://challenges.cloudflare.com https://www.instagram.com https://www.google.com https://maps.google.com",
    "worker-src 'self' blob:",
  ].join('; ');
  return [
    {key:'Content-Security-Policy',value:policy}, {key:'X-Frame-Options',value:'DENY'},
    {key:'X-Content-Type-Options',value:'nosniff'}, {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
    {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(self)'},
    ...(https?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[]),
  ];
}
