import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import vm from 'node:vm';
async function pure(path){const source=await readFile(new URL('../'+path,import.meta.url),'utf8');return import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));}
const {discountPricing,validateDiscountRules}=await pure('lib/discounts.ts');
const rule=(percent,scope='all',more={})=>({id:'rule-'+percent,name:'خصم',percent,scope,enabled:true,categoryIds:[],productIds:[],...more});
test('percentage pricing includes child categories and never compounds or overwrites base prices',()=>{
 const p={id:5,categoryId:3,price:15000,oldPrice:20000};
 const price=discountPricing([rule(5),rule(10,'categories',{categoryIds:[1]}),rule(20,'products',{productIds:[6]})],[{id:1},{id:2,parentId:1},{id:3,parentId:2}]);
 assert.deepEqual(price(p),{salePrice:13500,discountPercent:10,originalPrice:15000});assert.equal(p.price,15000);
 assert.equal(price({...p,id:6}).salePrice,12000);
 assert.equal(discountPricing([rule(10,'all',{enabled:false})],[])(p).salePrice,15000);
 assert.equal(discountPricing([rule(5)],[] )({...p,price:999}).salePrice,949);
 assert.equal(discountPricing([rule(100)],[])(p).salePrice,0);
 assert.throws(()=>validateDiscountRules([rule(101)]));assert.throws(()=>validateDiscountRules([rule(10,'products')]));
});
test('public checkout charges the same discounted amount shown on products',async()=>{
 const source=await readFile(new URL('../app/api/orders/route.ts',import.meta.url),'utf8');
 const tables={variants:'variants',products:'products',variantImages:'images',settings:'settings',orders:'orders',orderItems:'items'};
 const rows={variants:[{id:10,productId:5,stock:10,active:true}],products:[{id:5,name:'منتج',sku:'P5',price:10000,cost:3000,active:true,categoryId:1}],images:[],settings:[]};
 const saved=[];const db={select:()=>({from:t=>{const chain={where:()=>chain,limit:async()=>rows[t],then:(resolve,reject)=>Promise.resolve(rows[t]).then(resolve,reject)};return chain;}}),insert:t=>({values:x=>{saved.push([t,x]);return {returning:async()=>[{id:1,...x}],then:r=>Promise.resolve().then(r)};}})};
 const exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:n=>n==='@/db'?{getDb:()=>db}:n==='@/db/schema'?tables:n==='drizzle-orm'?{eq:()=>true,desc:x=>x}:n==='@/lib/auth'?{requireAdmin:async()=>true}:{getDiscountPricing:async()=>discountPricing([rule(10)],[])},Response,Date});
 const response=await exports.POST(new Request('https://test/api/orders',{method:'POST',body:JSON.stringify({customerName:'زبون',phone:'123',governorate:'بغداد',address:'عنوان',items:[{variantId:10,quantity:2}]})}));
 assert.equal(response.status,201);const body=await response.json();assert.equal(body.order.total,23000);assert.equal(body.order.items[0].unitPrice,9000);assert.equal(saved.find(([t])=>t==='items')[1].unitPrice,9000);
});
test('rapid scanner accepts different labels instantly, held code once, and re-arms identical labels after removal',async()=>{
 const {createScanGate}=await pure('lib/scan-gate.ts');const gate=createScanGate();assert.equal(gate.accept('A',0),true);
 for(let t=50;t<2000;t+=50)assert.equal(gate.accept('A',t),false);
 assert.equal(gate.accept('B',2000),true);assert.equal(gate.accept('C',2050),true);
 assert.equal(gate.accept('D',2100,true),false);assert.equal(gate.accept('D',2150),true);
 assert.equal(gate.accept('D',2200),false);assert.equal(gate.accept('D',3000),true);
});
test('camera uses valid SDK constraints and handles decoding before any camera shutdown',async()=>{
 const source=await readFile(new URL('../app/admin/pos/page.tsx',import.meta.url),'utf8');
 const start=source.indexOf(' async function open(){'),end=source.indexOf(' async function confirmSale()',start);
 const code=source.slice(start,end).replace("import('html5-qrcode')",'Promise.resolve(sdk)');
 const {createScanGate}=await pure('lib/scan-gate.ts');let callback,reads=[],stops=0,time=0;
 const scanProcessing={current:false};
 class Scanner{constructor(id,config){assert.equal(id,'shop-scanner');assert.deepEqual(Array.from(config.formatsToSupport),[0]);}async start(camera,config,success){assert.equal(Object.keys(camera).length,1);assert.equal(config.fps,20);assert.equal(config.videoConstraints.width.ideal,1280);callback=success;}getRunningTrackCapabilities(){return {};}}
 const context={starting:{current:false},scanner:{current:null},busy:false,locked:false,alive:{current:true},scanProcessing,rapid:{current:true},setMessage(){},setCamera(){},setScanComplete(){},setPendingRead:text=>reads.push(text),requestAnimationFrame:fn=>fn(),createScanGate,performance:{now:()=>time},navigator:{vibrate(){}},sdk:{Html5Qrcode:Scanner,Html5QrcodeSupportedFormats:{QR_CODE:0}},stop:async()=>{stops++;},Promise};
 vm.runInNewContext(ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText,context);
 await context.open();callback('A');assert.deepEqual(reads,['A']);assert.equal(stops,0);
 scanProcessing.current=false;time=50;callback('A');assert.equal(reads.length,1);time=100;callback('B');assert.deepEqual(reads,['A','B']);
});
