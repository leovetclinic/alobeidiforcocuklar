import {sync} from './pos-offline-store.js';
const CACHE='alobeidi-pos-shell-v1';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim());});
async function prepare(images=[]){
  const manifest=await fetch('/offline-assets.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('تعذر تجهيز ملفات الموقع');return r.json();});
  const cache=await caches.open(CACHE);
  // Existing assets stay available if a download or deployment is interrupted.
  const urls=[...manifest.assets,'/pos-offline-store.js'];
  for(let i=0;i<urls.length;i+=8)await Promise.all(urls.slice(i,i+8).map(async url=>{if(url==='/pos-offline-store.js'||!await cache.match(url)){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('تعذر تنزيل ملفات الأوفلاين');await cache.put(url,r);}}));
  const shell=await fetch('/admin/pos',{headers:{Accept:'text/html'},cache:'no-store'});
  if(!shell.ok||!(shell.headers.get('content-type')||'').includes('text/html'))throw Error('تعذر تجهيز واجهة البيع');
  await cache.put('/admin/pos',shell);
  for(let i=0;i<images.length;i+=6)await Promise.allSettled(images.slice(i,i+6).filter(url=>new URL(url,self.location.origin).origin===self.location.origin).map(async url=>{const r=await fetch(url);if(r.ok)await cache.put(url,r);}));
  await cache.put('/pos-ready',new Response(JSON.stringify({at:Date.now()})));
}
self.addEventListener('message',e=>{
  if(e.data?.type==='PREPARE')e.waitUntil(prepare(e.data.images||[]).then(()=>e.ports[0]?.postMessage({ok:true})).catch(error=>e.ports[0]?.postMessage({error:error.message})));
});
self.addEventListener('sync',e=>{if(e.tag==='alobeidi-pos-sales')e.waitUntil(sync());});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==self.location.origin||e.request.method!=='GET')return;
  if(u.pathname==='/pos-offline-store.js'){
    e.respondWith(fetch(e.request).then(async r=>{if(r.ok)(await caches.open(CACHE)).put(e.request,r.clone());return r;}).catch(()=>caches.open(CACHE).then(c=>c.match(e.request))));return;
  }
  if(u.pathname.startsWith('/assets/')){
    e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(e.request))||fetch(e.request).then(r=>{if(r.ok)cache.put(e.request,r.clone());return r;})));return;
  }
  if(u.pathname.startsWith('/api/images/')){e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));return;}
  if(e.request.mode==='navigate'&&u.pathname.startsWith('/admin'))e.respondWith(fetch(e.request).catch(async()=>{
    const shell=await(await caches.open(CACHE)).match('/admin/pos');if(shell&&u.pathname!=='/admin/pos')return Response.redirect(new URL('/admin/pos',self.location.origin),302);return shell||new Response('افتح البيع مرة واحدة بالإنترنت وجهّز العمل بدون نت.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
  }));
});
