import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
test('camera worker removes old page cache without intercepting requests or removing saved sales',async()=>{
 const handlers={},removed=[];let claimed=false,synced=0;
 const self={clients:{claim:async()=>{claimed=true;}},skipWaiting(){},addEventListener:(n,f)=>handlers[n]=f};
 const source=(await readFile(new URL('../public/pos-sw.js',import.meta.url),'utf8')).replace(/^import[^\n]+\n/,'');
 vm.runInNewContext(source,{self,caches:{keys:async()=>['alobeidi-pos-shell-v1','other-cache'],delete:async k=>removed.push(k)},sync:async()=>{synced++;}});
 let task;handlers.activate({waitUntil:p=>task=p});await task;
 assert.deepEqual(removed,['alobeidi-pos-shell-v1']);assert.equal(claimed,true);
 assert.equal(handlers.fetch,undefined);assert.equal(handlers.message,undefined);
 handlers.sync({tag:'alobeidi-pos-sales',waitUntil:p=>task=p});await task;assert.equal(synced,1);
});
