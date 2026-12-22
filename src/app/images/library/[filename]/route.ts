export async function GET(_request:Request,{params}:{params:Promise<{filename:string}>}){
 const{filename}=await params;if(!/^[a-f0-9]{64}\.webp$/.test(filename))return new Response(null,{status:404});
 const backend=process.env.STRAPI_URL;if(!backend)return new Response(null,{status:503});
 try{const response=await fetch(new URL('/uploads/artisano/'+filename,backend),{signal:AbortSignal.timeout(10000)});if(!response.ok)return new Response(null,{status:response.status===404?404:503});
  return new Response(response.body,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff',...(response.headers.get('etag')?{ETag:response.headers.get('etag')!}:{})}});
 }catch{return new Response(null,{status:503});}
}
