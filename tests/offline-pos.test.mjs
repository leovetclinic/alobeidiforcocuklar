import 'fake-indexeddb/auto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {putState,state,pending,catalog,enqueue,sync} from '../public/pos-offline-store.js';

test('durable offline invoices: drafts, reservations, lost responses, retry, conflicts and auth',async()=>{
 let idleCalls=0;globalThis.fetch=async()=>{idleCalls++;throw Error('no request expected');};await sync();assert.equal(idleCalls,0,'an empty queue must not fetch auth or the catalogue');
 const products=[{id:1,active:true,name:'منتج',price:5000,variants:[{id:10,stock:5}]}];
 await putState('catalog',{products,savedAt:1});await putState('draft',{lines:[{variantId:10,quantity:2}]});
 const sale={id:'offline-sale-001',occurredAt:1700000000000,items:[{variantId:10,quantity:2,unitPrice:5000,unitCost:2000}]};
 await enqueue(sale);await enqueue(sale);
 assert.equal((await pending()).length,1);assert.equal(await state('draft'),undefined);
 assert.equal((await catalog()).products[0].variants[0].stock,3);
 let stock=5,loseResponse=true,authed=true,posts=0;const accepted=new Map();
 globalThis.fetch=async(url,options={})=>{
  if(url==='/api/auth/me')return Response.json({authenticated:authed});
  if(url.startsWith('/api/products'))return Response.json({products:[{...products[0],variants:[{id:10,stock}]}]});
  assert.equal(url,'/api/pos');posts++;const x=JSON.parse(options.body);
  if(!authed)return Response.json({error:'login'},{status:401});
  if(accepted.has(x.id))return Response.json({ok:true});
  const qty=x.items.reduce((s,i)=>s+i.quantity,0);
  if(stock<qty)return Response.json({error:'stock conflict'},{status:409});
  accepted.set(x.id,x);stock-=qty;
  if(loseResponse){loseResponse=false;throw Error('response lost after commit');}
  return Response.json({ok:true});
 };
 await sync();assert.equal(stock,3);assert.equal((await pending()).length,1);
 assert.equal((await catalog()).products[0].variants[0].stock,3,'retain reservation while response is uncertain');
 await Promise.all([sync(),sync()]);
 assert.equal(stock,3);assert.equal(accepted.size,1);assert.equal((await pending()).length,0);
 assert.equal((await catalog()).products[0].variants[0].stock,3);
 assert.equal(accepted.get(sale.id).occurredAt,sale.occurredAt);
 assert.equal(accepted.get(sale.id).items[0].unitPrice,5000);
 await enqueue({...sale,id:'offline-sale-002',items:[{...sale.items[0],quantity:4}]});
 await sync();assert.equal((await pending())[0].status,'review');assert.equal(stock,3);
 authed=false;const before=posts;await sync();assert.equal(posts,before);assert.equal((await pending()).length,1);
 assert.equal((await catalog()).products[0].variants[0].stock,0);
 await putState('draft',{lines:[{variantId:10,quantity:1}]});await enqueue({...sale,id:'camera-sale-003',source:'camera'});assert.ok(await state('draft'),'camera scans must not erase a manually prepared invoice');
});
