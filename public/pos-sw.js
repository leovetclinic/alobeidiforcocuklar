import {sync} from './pos-offline-store.js';
// No fetch interception or bulk preparation. Preserve saved invoices.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key==='alobeidi-pos-shell-v1')await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('sync',e=>{if(e.tag==='alobeidi-pos-sales')e.waitUntil(sync());});
