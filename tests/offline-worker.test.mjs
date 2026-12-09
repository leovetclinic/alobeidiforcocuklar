import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
test('camera shell prepares once, restores cold offline entry, and never caches APIs',async()=>{
 const handlers={},entries=new Map(),removed=[],fetched=[];
 const key=k=>typeof k==='string'?k:new URL(k.url).pathname;
 const cache={match:async k=>entries.get(key(k))?.clone(),put:async(k,v)=>entries.set(key(k),v.clone())};
 let online=true;
 const self={location:{origin:'https://shop.test'},navigator:{onLine:true},clients:{claim:async()=>{}},skipWaiting(){},addEventListener:(n,f)=>handlers[n]=f};
 const source=(await readFile(new URL('../public/pos-sw.js',import.meta.url),'utf8')).replace(/^import[^\n]+\n/,'');
 vm.runInNewContext(source,{self,caches:{open:async()=>cache,delete:async k=>removed.push(k)},sync:async()=>{},Response,URL,AbortController,setTimeout,clearTimeout,fetch:async(url)=>{
 if(!online)throw Error('offline');fetched.push(url);
 if(url==='/offline-assets.json')return Response.json({assets:['/assets/app.js','/assets/scanner.js','/assets/jspdf-hash.js','/assets/CartesianChart-hash.js']});
 return new Response(String(url).startsWith('/admin')?'<html>camera shell</html>':'asset',{headers:{'Content-Type':String(url).startsWith('/admin')?'text/html':'text/javascript'}});
 }});
 let task;handlers.message({data:{type:'PREPARE_CAMERA'},waitUntil:p=>task=p});await task;
 assert.ok(entries.has('/admin'));assert.ok(entries.has('/admin/pos'));assert.ok(entries.has('/assets/scanner.js'));assert.ok(!entries.has('/assets/jspdf-hash.js'));assert.ok(!entries.has('/assets/CartesianChart-hash.js'));
 const count=fetched.length;handlers.message({data:{type:'PREPARE_CAMERA'},waitUntil:p=>task=p});await task;assert.equal(fetched.length,count+1,'unchanged build checks only a small manifest');
 online=false;self.navigator.onLine=false;
 let response;handlers.fetch({request:{url:'https://shop.test/admin',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.match(await(await response).text(),/camera shell/);
 handlers.fetch({request:{url:'https://shop.test/admin/pos',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.match(await(await response).text(),/camera shell/);
 handlers.fetch({request:{url:'https://shop.test/admin/statistics',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.equal((await response).headers.get('Location'),'https://shop.test/admin');
 response=null;handlers.fetch({request:{url:'https://shop.test/api/pos',method:'POST'},respondWith:p=>response=p});assert.equal(response,null);
 response=null;handlers.fetch({request:{url:'https://shop.test/api/auth/me',method:'GET'},respondWith:p=>response=p});assert.equal(response,null);
});
