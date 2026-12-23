import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const headers = { 'Cache-Control':'no-store' };
  const error = (code:string,status:number) => NextResponse.json({code},{status,headers});
  const origin = request.headers.get('origin');
  const expectedOrigin = new URL(process.env.SITE_URL || request.url).origin;
  let localAlias=false;
  try{const expected=new URL(expectedOrigin),actual=new URL(origin||'');localAlias=['localhost','127.0.0.1'].includes(expected.hostname)&&['localhost','127.0.0.1'].includes(actual.hostname)&&expected.protocol===actual.protocol&&expected.port===actual.port;}catch{}
  if (!origin || origin !== expectedOrigin&&!localAlias) {
    return error('ORIGIN_NOT_ALLOWED',403);
  }
  if(new URL(request.url).search)return error('INVALID_NEWSLETTER',400);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return error('INVALID_CONTENT_TYPE',415);
  const key=request.headers.get('idempotency-key');
  if(!key||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))return error('INVALID_NEWSLETTER',400);
  let raw='';
  try{
    const reader=request.body?.getReader();if(!reader)return error('INVALID_NEWSLETTER',400);
    const chunks:Uint8Array[]=[];let size=0;
    while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>8192){await reader.cancel();return error('REQUEST_TOO_LARGE',413);}chunks.push(part.value);}
    raw=Buffer.concat(chunks).toString('utf8');JSON.parse(raw);
  }catch{return error('INVALID_NEWSLETTER',400);}
  const secret=process.env.CONTACT_BFF_SECRET,backend=process.env.STRAPI_URL;
  if(!secret||secret.length<32||!backend)return error('NEWSLETTER_NOT_CONFIGURED',503);
  try{
    const response=await fetch(new URL('/api/v1/newsletter',backend),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-contact-key':secret,'Idempotency-Key':key},body:raw,cache:'no-store',signal:AbortSignal.timeout(15000)});
    const value=await response.json(),retry=response.headers.get('Retry-After');
    const responseHeaders={...headers,...(retry&&/^\d{1,5}$/.test(retry)?{'Retry-After':retry}:{})};
    if(response.ok&&(value.status==='accepted'||value.status==='processing'))return NextResponse.json({status:value.status},{status:value.status==='accepted'?200:202,headers:responseHeaders});
    const code=typeof value.code==='string'&&/^([A-Z_]{3,50})$/.test(value.code)?value.code:'NEWSLETTER_UNAVAILABLE';
    return NextResponse.json({code},{status:[400,403,409,413,415,429,503].includes(response.status)?response.status:503,headers:responseHeaders});
  }catch{return error('NEWSLETTER_UNAVAILABLE',503);}
}
