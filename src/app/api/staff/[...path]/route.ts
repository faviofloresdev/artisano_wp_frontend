import { NextResponse } from 'next/server';
import {readRequestBody,RequestBodyTooLarge} from '@/lib/request-body';
const authMethods = new Map([
  ['auth/sign-in/email','POST'],['auth/sign-out','POST'],['auth/get-session','GET'],
  ['auth/two-factor/enable','POST'],['auth/two-factor/verify-totp','POST'],['auth/two-factor/verify-backup-code','POST'],
  ['session','GET'],['categories','GET'],['dashboard','GET'],
]);
async function proxy(request:Request, context:{params:Promise<{path:string[]}>}) {
  const path=(await context.params).path.join('/');
  const contentRoute = path==='content' && request.method==='GET' || /^content\/[a-z][a-z0-9-]{0,60}$/.test(path) && request.method==='POST';
  const emailRoute=path==='email-templates'&&request.method==='GET'||/^email-templates\/[a-z][a-z0-9-]{0,59}(?:\/test)?$/.test(path)&&request.method==='POST';
  const managementRoute=request.method==='GET'&&(/^manage\/[a-z-]+$/.test(path)||path==='manage/finances/export')||request.method==='POST'&&/^manage\/[a-z-]+\/[0-9a-f-]{36}$/.test(path);
  const usersRoute=path==='users'&&['GET','POST'].includes(request.method)||request.method==='POST'&&/^users\/[A-Za-z0-9_-]{1,80}(?:\/password-link)?$/.test(path)||request.method==='POST'&&/^password\/(request|reset)$/.test(path);
  const mediaRoute=path==='media/upload'&&request.method==='POST';
  const labelRoute=request.method==='GET'&&/^sales\/orders\/[0-9a-f-]{36}\/labels(?:\/[0-9a-f-]{36}\/file)?$/.test(path)||request.method==='POST'&&/^sales\/orders\/[0-9a-f-]{36}\/label-jobs\/[0-9a-f-]{36}\/(retry|recover)$/.test(path);
  const salesRoute=request.method==='GET'&&(/^sales\/(options|orders)$/.test(path)||/^sales\/orders\/[0-9a-f-]{36}$/.test(path))||request.method==='POST'&&(/^sales\/(quote|orders)$/.test(path)||/^sales\/orders\/[0-9a-f-]{36}\/(transition|archive|payment)$/.test(path));
  const headers=new Headers({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
  if(!usersRoute && !managementRoute && !mediaRoute && !contentRoute && !emailRoute && !salesRoute && !labelRoute && authMethods.get(path)!==request.method) return NextResponse.json({error:{code:'STAFF_ROUTE_NOT_ALLOWED'}},{status:404,headers});
  const publicUrl=process.env.SITE_URL;
  const backend=process.env.STRAPI_URL;
  if(!backend || !publicUrl) return NextResponse.json({error:{code:'STAFF_NOT_CONFIGURED'}},{status:503,headers});
  const expectedOrigin=new URL(publicUrl).origin;
  if(request.method!=='GET' && request.headers.get('origin')!==expectedOrigin) return NextResponse.json({error:{code:'ORIGIN_NOT_ALLOWED'}},{status:403,headers});
  const incoming=new URL(request.url);
  if(!['categories','content','email-templates','dashboard'].includes(path) && !salesRoute && !labelRoute && !managementRoute && incoming.search) return NextResponse.json({error:{code:'INVALID_STAFF_QUERY'}},{status:400,headers});
  const url=new URL(path.startsWith('auth/')?`api/staff/${path}`:`api/v1/staff/${path}`,backend.endsWith('/')?backend:backend+'/');
  url.search=incoming.search;
  const forward=new Headers({Origin:expectedOrigin});
  const cookie=request.headers.get('cookie');if(cookie)forward.set('Cookie',cookie);
  let body:string|undefined;
  if(request.method==='POST'){
    if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:{code:'INVALID_CONTENT_TYPE'}},{status:415,headers});
    try{body=await readRequestBody(request,mediaRoute?8000000:managementRoute?131072:contentRoute?131072:emailRoute?32768:salesRoute?16384:8192);}
    catch(error){return NextResponse.json({error:{code:error instanceof RequestBodyTooLarge?'REQUEST_TOO_LARGE':'INVALID_STAFF_REQUEST'}},{status:error instanceof RequestBodyTooLarge?413:400,headers});}
    forward.set('Content-Type','application/json');
  }
  try {
    const response=await fetch(url,{method:request.method,headers:forward,body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(path.startsWith('auth/')?30000:path==='sales/quote'?20000:labelRoute?60000:8000)});
    for(const value of response.headers.getSetCookie())headers.append('Set-Cookie',value);
    if(response.headers.has('retry-after'))headers.set('Retry-After',response.headers.get('retry-after')!);
    if(labelRoute&&path.endsWith('/file')&&response.ok){headers.set('Content-Type',response.headers.get('content-type')||'application/octet-stream');headers.set('Content-Disposition',response.headers.get('content-disposition')||'attachment');headers.set('X-Content-Type-Options','nosniff');return new Response(await response.arrayBuffer(),{status:response.status,headers});}
    return new Response(await response.text(),{status:response.status,headers:new Headers([...headers,['Content-Type','application/json']])});
  } catch { return NextResponse.json({error:{code:'STAFF_SERVICE_UNAVAILABLE'}},{status:503,headers}); }
}
export const GET=proxy;
export const POST=proxy;
