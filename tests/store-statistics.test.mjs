import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const src=await readFile(new URL('../lib/store-statistics.ts',import.meta.url),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {summarizeStore,baghdadDate}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const time=Date.parse('2026-12-01T12:00:00+03:00');
const base={products:[{id:1,name:'shirt',sku:'S1',price:100,cost:40}],variants:[{productId:1,stock:10}],orders:[{id:1,status:'delivered',createdAt:time,deliveredAt:time,phone:'123',customerName:'A'},{id:2,status:'pending',createdAt:time}],orderItems:[{orderId:1,productId:1,productName:'shirt',quantity:2,unitPrice:100,unitCost:40,inventoryApplied:true,status:'approved'},{orderId:2,productId:1,productName:'shirt',quantity:5,unitPrice:100,inventoryApplied:false,status:'pending'}],sales:[{created_at:time,items:JSON.stringify([{name:'shirt',sku:'S1',quantity:3,price:100,cost:40}])}],ledger:[{kind:'expense',category:'rent',amount:50,occurred_at:time},{kind:'income',category:'other',amount:25,occurred_at:time},{kind:'expense',category:'deleted',amount:999,occurred_at:time,deleted_at:time}],from:'2026-12-01',to:'2026-12-31'};
test('uses delivered website sales once, merges POS by SKU and excludes pending revenue',()=>{
 const x=summarizeStore(base);assert.equal(x.totals.website,200);assert.equal(x.totals.shop,300);assert.equal(x.totals.revenue,525);assert.equal(x.totals.cost,200);assert.equal(x.totals.expenses,50);assert.equal(x.totals.profit,275);assert.equal(x.topSold.length,1);assert.equal(x.topSold[0].quantity,5);assert.equal(x.topDemand[0].quantity,7);assert.equal(x.customers[0].amount,200);assert.equal(x.inventory.cost,400);assert.equal(x.inventory.retail,1000);
});
test('month boundaries use Baghdad time and preserve historical monthly totals',()=>{
 assert.equal(baghdadDate(Date.parse('2026-11-30T21:30:00Z')),'2026-12-01');
 const x=summarizeStore({...base,from:'2026-11-01'});assert.equal(x.months.length,2);assert.equal(x.months[0].revenue,0);assert.equal(x.months[1].profit,275);
 const empty=summarizeStore({...base,from:'2027-01-01',to:'2027-01-31'});assert.equal(empty.totals.revenue,0);assert.equal(empty.inventory.units,10);
});
test('undo and rejection disappear from sold and demanded rankings',()=>{
 const x=summarizeStore({...base,orders:base.orders.map(o=>({...o,status:'cancelled'})),orderItems:base.orderItems.map(i=>({...i,status:'rejected',inventoryApplied:false})),sales:[],ledger:[]});assert.equal(x.totals.revenue,0);assert.equal(x.topSold.length,0);assert.equal(x.topDemand.length,0);
});
