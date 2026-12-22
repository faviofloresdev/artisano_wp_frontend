/** Accept public post/reel permalinks only; never embed arbitrary HTML or hosts. */
export function instagramPostUrl(value:unknown):string|null{
 if(typeof value!=='string'||value.length>500)return null;
 try{const url=new URL(value.trim());
  if(url.protocol!=='https:'||!['instagram.com','www.instagram.com'].includes(url.hostname)||url.username||url.password||url.port)return null;
  const match=url.pathname.match(/^\/(p|reel)\/([A-Za-z0-9_-]{5,80})\/?$/);
  return match?`https://www.instagram.com/${match[1]}/${match[2]}/`:null;
 }catch{return null;}
}

/** Read official embed markup as text. Only the canonical permalink is retained. */
export function instagramInputUrl(value:unknown):string|null{
 const direct=instagramPostUrl(value);if(direct)return direct;
 if(typeof value!=='string'||value.length>30000)return null;
 const blocks=[...value.matchAll(/<blockquote\b([^>]*)>/gi)];
 if(blocks.length!==1)return null;
 const links=[...blocks[0][1].matchAll(/\bdata-instgrm-permalink\s*=\s*(["'])(.*?)\1/gi)];
 if(links.length!==1)return null;
 return instagramPostUrl(links[0][2].replace(/&amp;|&#0*38;|&#x0*26;/gi,'&'));
}
