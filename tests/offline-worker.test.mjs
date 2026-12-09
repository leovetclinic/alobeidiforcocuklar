import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
test('offline preparation caches shell/assets; navigation falls back; API writes are never cached',async()=>{
 const handlers={},entries=new Map(),cache={match:async k=>entries.get(typeof k==='string'?k:new URL(k.url).pathname)?.clone(),put:async(k,v)=>entries.set(typeof k==='string'?k:new URL(k.url).pathname,v.clone())};
 let online=true,answer;
 const context={self:{location:{origin:'https://shop.test'},clients:{claim:async()=>{}},skipWaiting(){},addEventListener:(n,fn)=>handlers[n]=fn},caches:{open:async()=>cache},Response,URL,fetch:async url=>{
  if(!online)throw Error('offline');
  if(url==='/offline-assets.json')return Response.json({assets:['/assets/app.js','/assets/scanner.js','/assets/print.js']});
  return new Response(url==='/admin/pos'?'<html>cached POS</html>':'asset',{headers:{'Content-Type':url==='/admin/pos'?'text/html':'text/javascript'}});
 },sync:async()=>{}};
 const source=(await readFile(new URL('../public/pos-sw.js',import.meta.url),'utf8')).replace(/^import[^\n]+\n/,'');
 vm.runInNewContext(source,context);
 let task;handlers.message({data:{type:'PREPARE'},ports:[{postMessage:x=>answer=x}],waitUntil:p=>task=p});await task;
 assert.equal(answer.ok,true);assert.ok(entries.has('/pos-ready'));assert.ok(entries.has('/assets/scanner.js'));assert.ok(entries.has('/assets/print.js'));
 online=false;
 let response;handlers.fetch({request:{url:'https://shop.test/admin/pos',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.match(await(await response).text(),/cached POS/);
 handlers.fetch({request:{url:'https://shop.test/admin',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.equal((await response).headers.get('Location'),'https://shop.test/admin/pos');
 response=null;handlers.fetch({request:{url:'https://shop.test/api/pos',method:'POST'},respondWith:p=>response=p});assert.equal(response,null);
 response=null;handlers.fetch({request:{url:'https://shop.test/api/auth/me',method:'GET'},respondWith:p=>response=p});assert.equal(response,null);
});
