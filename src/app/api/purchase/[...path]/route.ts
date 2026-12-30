import{NextRequest,NextResponse}from'next/server';
import{randomBytes}from'node:crypto';
import{emptyCart}from'@/lib/purchase-types';
const cookieName='artisano_cart';
const headers={'Cache-Control':'no-store'};
function allowedOrigin(request:NextRequest){
 try{const expected=new URL(process.env.SITE_URL||request.url),origin=new URL(request.headers.get('origin')||'');const local=['127.0.0.1','localhost','[::1]'];return origin.origin===expected.origin||(local.includes(expected.hostname)&&local.includes(origin.hostname)&&origin.port===expected.port&&origin.protocol===expected.protocol);}catch{return false;}
}
async function handle(request:NextRequest,context:{params:Promise<{path:string[]}>}){
 const path=(await context.params).path.join('/'),method=request.method;
 const testMode=process.env.PURCHASE_TEST_MODE==='true';
 if(!((method==='GET'&&path==='cart')||(method==='PUT'&&path==='cart/line')||(method==='POST'&&path==='checkout/quote')||(method==='POST'&&(path==='checkout/stripe'||/^checkout\/stripe\/[0-9a-f-]{36}\/(resume|cancel)$/.test(path)))||(testMode&&method==='POST'&&path==='checkout/simulate')||(testMode&&method==='GET'&&/^orders\/[0-9a-f-]{36}$/.test(path))))return NextResponse.json({error:{code:'NOT_FOUND'}},{status:404,headers});
 const locale=request.nextUrl.searchParams.get('locale');
 if(!['es','en'].includes(locale||'')||[...request.nextUrl.searchParams.keys()].some(k=>k!=='locale')||request.nextUrl.searchParams.getAll('locale').length!==1)return NextResponse.json({error:{code:'INVALID_PURCHASE_REQUEST'}},{status:400,headers});
 if(method!=='GET'&&!allowedOrigin(request))return NextResponse.json({error:{code:'ORIGIN_NOT_ALLOWED'}},{status:403,headers});
 let body:string|undefined;
 if(method!=='GET'){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:{code:'INVALID_CONTENT_TYPE'}},{status:415,headers});
  const reader=request.body?.getReader();let length=0;const chunks:Uint8Array[]=[];
  if(reader)while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>8192){await reader.cancel();return NextResponse.json({error:{code:'REQUEST_TOO_LARGE'}},{status:413,headers});}chunks.push(part.value);}
  body=Buffer.concat(chunks).toString('utf8');try{JSON.parse(body);}catch{return NextResponse.json({error:{code:'INVALID_PURCHASE_REQUEST'}},{status:400,headers});}
 }
 const current=request.cookies.get(cookieName)?.value,valid=typeof current==='string'&&/^[A-Za-z0-9_-]{43}$/.test(current);
 if(method==='GET'&&!valid)return path==='cart'?NextResponse.json({data:emptyCart},{headers}):NextResponse.json({error:{code:'NOT_FOUND'}},{status:404,headers});
 const secret=process.env.PURCHASE_BFF_SECRET,origin=process.env.STRAPI_URL;
 if(!secret||!origin)return NextResponse.json({error:{code:'PURCHASE_NOT_CONFIGURED'}},{status:503,headers});
 const token=valid?current:randomBytes(32).toString('base64url');
 const finish=(data:unknown,status:number,retry?:string|null)=>{const result=NextResponse.json(data,{status,headers});if(retry&&/^\d{1,4}$/.test(retry))result.headers.set('Retry-After',retry);if(status===410)result.cookies.delete(cookieName);else if(!valid)result.cookies.set(cookieName,token,{httpOnly:true,sameSite:'lax',secure:new URL(process.env.SITE_URL||request.url).protocol==='https:',path:'/',maxAge:30*86400});return result;};
 const url=new URL(`/api/v1/purchase/${path}`,origin);url.searchParams.set('locale',locale!);
 try{
  const response=await fetch(url,{method,headers:{'Content-Type':'application/json','X-Purchase-Key':secret,Authorization:`Bearer ${token}`,...(method==='PUT'||path==='checkout/simulate'||path==='checkout/stripe'?{'Idempotency-Key':request.headers.get('idempotency-key')||''}:{})},...(body?{body}:{}),cache:'no-store',signal:AbortSignal.timeout(path==='checkout/quote'?20000:8000)});
  return finish(await response.json(),response.status,response.headers.get('retry-after'));
 }catch{return finish({error:{code:'PURCHASE_UNAVAILABLE'}},503);}
}
export const GET=handle,PUT=handle,POST=handle;
