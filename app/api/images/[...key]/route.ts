import {env} from "cloudflare:workers";
import {mediaRange} from "@/lib/media-range";
const headers=(obj:any)=>new Headers({"content-type":obj.httpMetadata?.contentType||"application/octet-stream","cache-control":"public, max-age=31536000, immutable","accept-ranges":"bytes","etag":obj.httpEtag});
export async function GET(req:Request,{params}:{params:Promise<{key:string[]}>}){
 const key=(await params).key.join("/"),range=req.headers.get("range");
 if(range){
  const meta=await env.BUCKET.head(key);if(!meta)return new Response("Not found",{status:404});
  const part=mediaRange(range,meta.size),h=headers(meta);
  if(!part){h.set("content-range",`bytes */${meta.size}`);return new Response(null,{status:416,headers:h});}
  const obj=await env.BUCKET.get(key,{range:part});if(!obj)return new Response("Not found",{status:404});
  h.set("content-length",String(part.length));h.set("content-range",`bytes ${part.offset}-${part.offset+part.length-1}/${meta.size}`);
  return new Response(obj.body,{status:206,headers:h});
 }
 const obj=await env.BUCKET.get(key);if(!obj)return new Response("Not found",{status:404});
 const h=headers(obj);h.set("content-length",String(obj.size));return new Response(obj.body,{headers:h});
}
export async function HEAD(_:Request,{params}:{params:Promise<{key:string[]}>}){const obj=await env.BUCKET.head((await params).key.join("/"));if(!obj)return new Response(null,{status:404});const h=headers(obj);h.set("content-length",String(obj.size));return new Response(null,{headers:h});}
