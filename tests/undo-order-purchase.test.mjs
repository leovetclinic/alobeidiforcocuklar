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

test('undo repairs a historical variant reference only when its product/color/size/age match uniquely',async()=>{
 const {undoOrderPurchase}=await load('lib/undo-order-purchase.ts');let statements=[],ambiguous=false;
 const database={prepare:sql=>({bind:(...params)=>({sql,params,all:async()=>({results:sql.startsWith('SELECT i.id')?[{id:3,product_id:8,product_name:'طلب قديم',color_name:'أزرق',size:'6',age:'6-9'}]:ambiguous?[{id:99},{id:100}]:[{id:99}]})})}),batch:async values=>{statements=values;}};
 await undoOrderPurchase(database,7);assert.equal(statements.length,4);assert.match(statements[0].sql,/UPDATE order_items SET variant_id/);assert.deepEqual(statements[0].params,[99,3,7,7]);
 statements=[];ambiguous=true;await assert.rejects(undoOrderPurchase(database,7),/لم تتغير كميات الطلب/);assert.equal(statements.length,0);
});

test('successful undo updates the same order immediately even when refreshing the full list stalls',async()=>{
 const source=await readFile(new URL('../app/admin/sales/page.tsx',import.meta.url),'utf8'),start=source.indexOf('  async function orderAction('),end=source.indexOf('  async function remove(',start);let orders=[{id:7,status:'delivered',inventoryApplied:true,customerName:'customer',items:[{id:3,quantity:2,status:'approved',inventoryApplied:true}]}],view='archive',working='';
 const busy={current:false},context={orderActionBusy:busy,working:'',confirm:()=>{throw Error('undo must not depend on a native dialog')},setActionNotice(){},setNotice(){},setWorking:value=>working=value,setOrders:fn=>orders=fn(orders),changeView:value=>view=value,load:()=>new Promise(()=>{}),fetch:async()=>Response.json({ok:true}),AbortController,setTimeout,clearTimeout,Error};
 vm.runInNewContext(ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,context);
 await context.orderAction(orders[0],'undoPurchase');assert.equal(busy.current,false);assert.equal(working,'');assert.equal(view,'active');assert.equal(orders[0].status,'shipping');assert.equal(orders[0].customerName,'customer');assert.equal(orders[0].items[0].quantity,2);assert.equal(orders[0].items[0].inventoryApplied,false);
});
