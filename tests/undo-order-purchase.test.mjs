import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import ts from 'typescript';import vm from 'node:vm';
async function load(path,imports={}){const source=await readFile(new URL('../'+path,import.meta.url),'utf8'),exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:n=>imports[n],Response,Date,Error});return exports;}
test('undo action checks authentication, ownership of existing order and pending retries',async()=>{
 let authenticated=false,status='delivered',calls=0,found=true;
 const getDb=()=>({select:()=>({from:()=>({where:()=>({limit:async()=>found?[{id:7,status}]:[]})})})});
 const api=await load('app/api/orders/[id]/route.ts',{'@/db':{getDb},'@/db/schema':{orders:{id:'id'},orderItems:{},variants:{}},'drizzle-orm':{eq:()=>true},'@/lib/auth':{requireAdmin:async()=>authenticated},'cloudflare:workers':{env:{DB:'database'}},'@/lib/undo-order-purchase':{undoOrderPurchase:async(db,id)=>{assert.equal(db,'database');assert.equal(id,7);calls++;}}});
 const request={json:async()=>({action:'undoPurchase'})},params={params:Promise.resolve({id:'7'})};
 assert.equal((await api.PATCH(request,params)).status,401);assert.equal(calls,0);
 authenticated=true;assert.equal((await api.PATCH(request,params)).status,200);assert.equal(calls,1);
 status='shipping';assert.equal((await api.PATCH(request,params)).status,200);assert.equal(calls,1);
 found=false;assert.equal((await api.PATCH(request,params)).status,404);assert.equal(calls,1);
});
test('financial summary excludes returned website items after undo',async()=>{
 const {summarizeStore}=await load('lib/store-statistics.ts');const base={products:[],variants:[],orders:[{id:1,status:'delivered',createdAt:1000,deliveredAt:1000}],orderItems:[{orderId:1,quantity:2,unitPrice:100,unitCost:40,inventoryApplied:true,status:'approved',productName:'test'}],sales:[],ledger:[],from:'1970-01-01',to:'1970-01-31'};
 assert.equal(summarizeStore(base).totals.revenue,200);
 const after=summarizeStore({...base,orders:[{...base.orders[0],status:'shipping',deliveredAt:null}],orderItems:[{...base.orderItems[0],status:'pending',inventoryApplied:false}]});
 assert.equal(after.totals.revenue,0);assert.equal(after.totals.profit,0);assert.equal(after.totals.units,0);
});
