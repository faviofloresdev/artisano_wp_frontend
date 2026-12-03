import { NextResponse } from 'next/server';
const authMethods = new Map([
  ['auth/sign-in/email','POST'],['auth/sign-out','POST'],['auth/get-session','GET'],
  ['auth/two-factor/enable','POST'],['auth/two-factor/verify-totp','POST'],['auth/two-factor/verify-backup-code','POST'],
  ['session','GET'],['categories','GET'],
]);
async function proxy(request:Request, context:{params:Promise<{path:string[]}>}) {
  const path=(await context.params).path.join('/');
  const headers=new Headers({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
  if(authMethods.get(path)!==request.method) return NextResponse.json({error:{code:'STAFF_ROUTE_NOT_ALLOWED'}},{status:404,headers});
  const publicUrl=process.env.SITE_URL;
  const backend=process.env.STRAPI_URL;
  if(!backend || !publicUrl) return NextResponse.json({error:{code:'STAFF_NOT_CONFIGURED'}},{status:503,headers});
  const expectedOrigin=new URL(publicUrl).origin;
  if(request.method!=='GET' && request.headers.get('origin')!==expectedOrigin) return NextResponse.json({error:{code:'ORIGIN_NOT_ALLOWED'}},{status:403,headers});
  const incoming=new URL(request.url);
  if(path!=='categories' && incoming.search) return NextResponse.json({error:{code:'INVALID_STAFF_QUERY'}},{status:400,headers});
  const url=new URL(path.startsWith('auth/')?`api/staff/${path}`:`api/v1/staff/${path}`,backend.endsWith('/')?backend:backend+'/');
  url.search=incoming.search;
  const forward=new Headers({Origin:expectedOrigin});
  const cookie=request.headers.get('cookie');if(cookie)forward.set('Cookie',cookie);
  let body:string|undefined;
  if(request.method==='POST'){
    if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:{code:'INVALID_CONTENT_TYPE'}},{status:415,headers});
    body=await request.text();if(new TextEncoder().encode(body).length>8192)return NextResponse.json({error:{code:'REQUEST_TOO_LARGE'}},{status:413,headers});
    forward.set('Content-Type','application/json');
  }
  try {
    const response=await fetch(url,{method:request.method,headers:forward,body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(8000)});
    for(const value of response.headers.getSetCookie())headers.append('Set-Cookie',value);
    if(response.headers.has('retry-after'))headers.set('Retry-After',response.headers.get('retry-after')!);
    return new Response(await response.text(),{status:response.status,headers:new Headers([...headers,['Content-Type','application/json']])});
  } catch { return NextResponse.json({error:{code:'STAFF_SERVICE_UNAVAILABLE'}},{status:503,headers}); }
}
export const GET=proxy;
export const POST=proxy;
