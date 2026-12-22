import type { NextConfig } from 'next';
const config: NextConfig = { poweredByHeader: false, agentRules: false, experimental: { agentUpgrade: false },
 allowedDevOrigins: ['127.0.0.1', 'localhost'],
 async redirects(){return[
  {source:'/es/envios-y-devoluciones',destination:'/es/preguntas-frecuentes#shipping',permanent:true},
  {source:'/en/shipping-and-returns',destination:'/en/faq#shipping',permanent:true},
 ];}
};
export default config;
