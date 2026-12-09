import {sync} from './pos-offline-store.js';
const CACHE='alobeidi-camera-shell-v2';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{await caches.delete('alobeidi-pos-shell-v1');await self.clients.claim();})()));
let preparing;
async function prepare(){
 if(preparing)return preparing;
 preparing=(async()=>{
  const cache=await caches.open(CACHE),manifest=await fetch('/offline-assets.json',{cache:'no-cache',priority:'low'}).then(r=>{if(!r.ok)throw Error('manifest');return r.json();});
  const version=JSON.stringify(manifest.assets);
  const ready=await cache.match('/camera-ready');
  if(ready&&await ready.text()===version)return;
  // Immutable assets are downloaded once, at idle, in just two lanes.
  // Printing and analytics are disabled offline and are not prefetched.
  const assets=manifest.assets.filter(url=>!/(jspdf|CartesianChart|admin-overview|html2canvas|purify|canvg)/i.test(url));
  for(let i=0;i<assets.length;i+=2)await Promise.all(assets.slice(i,i+2).map(async url=>{if(!await cache.match(url)){const r=await fetch(url,{priority:'low'});if(!r.ok)throw Error('asset');await cache.put(url,r);}}));
  const module=await fetch('/pos-offline-store.js',{cache:'no-cache',priority:'low'});if(!module.ok)throw Error('module');await cache.put('/pos-offline-store.js',module);
  for(const path of ['/admin','/admin/pos']){const r=await fetch(path,{headers:{Accept:'text/html'},cache:'no-cache',priority:'low'});if(!r.ok||!(r.headers.get('content-type')||'').includes('text/html'))throw Error('shell');await cache.put(path,r);}
  await cache.put('/camera-ready',new Response(version));
 })().finally(()=>{preparing=null;});
 return preparing;
}
self.addEventListener('message',e=>{if(e.data?.type==='PREPARE_CAMERA')e.waitUntil(prepare().catch(()=>{}));});
self.addEventListener('sync',e=>{if(e.tag==='alobeidi-pos-sales')e.waitUntil(sync());});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(u.origin!==self.location.origin||e.request.method!=='GET')return;
 if(u.pathname.startsWith('/assets/')||u.pathname==='/pos-offline-store.js'){
  e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));return;
 }
 if(e.request.mode==='navigate'&&u.pathname.startsWith('/admin'))e.respondWith((async()=>{
  const cache=await caches.open(CACHE),path=u.pathname==='/admin/pos'?'/admin/pos':'/admin';
  const fallback=async()=>{const shell=await cache.match(path);if(shell){if(u.pathname!==path)return Response.redirect(new URL(path,self.location.origin),302);return shell;}return new Response('افتح الإدارة مرة بالإنترنت حتى تنحفظ واجهة الكاميرا.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});};
  if(self.navigator?.onLine===false)return fallback();
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
  try{return await fetch(e.request,{signal:abort.signal});}catch{return fallback();}finally{clearTimeout(timer);}
 })());
});
