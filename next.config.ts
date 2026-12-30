import type { NextConfig } from 'next';
import {securityHeaders} from './src/lib/security-headers';
const config: NextConfig = { poweredByHeader: false, agentRules: false, experimental: { agentUpgrade: false, globalNotFound:true },
 allowedDevOrigins: ['127.0.0.1', 'localhost'],
 async headers(){const options={development:process.env.NODE_ENV==='development',https:process.env.SITE_URL?.startsWith('https://')===true};return[
  {source:'/:path*',headers:securityHeaders({...options,maps:true})},
  {source:'/admin/:path*',headers:securityHeaders(options)},
  {source:'/api/:path*',headers:securityHeaders(options)},
 ];},
 async redirects(){return[
  {source:'/es/envios-y-devoluciones',destination:'/es/preguntas-frecuentes#shipping',permanent:true},
  {source:'/en/shipping-and-returns',destination:'/en/faq#shipping',permanent:true},
 ];}
};
export default config;
