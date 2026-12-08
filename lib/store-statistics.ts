type Row=Record<string,any>;
export const baghdadDate=(time:number)=>new Date(time+3*3600000).toISOString().slice(0,10);
export function summarizeStore({products,variants,orders,orderItems,sales,ledger,from,to}:{products:Row[];variants:Row[];orders:Row[];orderItems:Row[];sales:Row[];ledger:Row[];from:string;to:string}){
 const inRange=(time:number)=>{const day=baghdadDate(time);return day>=from&&day<=to;};
 const pmap=new Map(products.map(p=>[p.id,p])),omap=new Map(orders.map(o=>[o.id,o]));
 const inventory={products:products.length,units:0,cost:0,retail:0};
 for(const v of variants){const p=pmap.get(v.productId);if(!p)continue;inventory.units+=v.stock;inventory.cost+=v.stock*(p.cost||0);inventory.retail+=v.stock*(v.priceOverride??p.price);}
 const rows:Row[]=[],demand=new Map<string,Row>();
 for(const i of orderItems){const o=omap.get(i.orderId);if(!o)continue;const key=String(i.productId||i.productCode||i.productName);
 if(inRange(o.createdAt)&&i.status!=='rejected'&&o.status!=='cancelled'){const d=demand.get(key)||{name:i.productName,quantity:0,amount:0};d.quantity+=i.quantity;d.amount+=i.quantity*i.unitPrice;demand.set(key,d);}
 if(o.status==='delivered'&&i.inventoryApplied){rows.push({key,name:i.productName,quantity:i.quantity,amount:i.quantity*i.unitPrice,cost:i.quantity*(i.unitCost||0),time:o.deliveredAt||o.createdAt,source:'الموقع',customer:o.phone,customerName:o.customerName,orderId:o.id});}}
 for(const s of sales){let items:Row[]=[];try{items=typeof s.items==='string'?JSON.parse(s.items):s.items;}catch{}for(const i of items||[])rows.push({key:String(i.productId||i.product_id||i.sku||i.name),name:i.name,quantity:i.quantity,amount:i.quantity*i.price,cost:i.quantity*(i.cost||0),time:s.created_at,source:'بيع المحل / الباركود'});}
 // SKU unifies shop snapshots with website product IDs, including historical sales.
 for(const r of rows){const p=products.find(p=>p.sku===r.key);if(p)r.key=String(p.id);}
 const months=new Map<string,Row>(),days=new Map<string,Row>();
 const month=(time:number)=>{const key=baghdadDate(time).slice(0,7);if(!months.has(key))months.set(key,{month:key,revenue:0,cost:0,expenses:0,profit:0});return months.get(key)!;};
 const day=(time:number)=>{const key=baghdadDate(time);if(!days.has(key))days.set(key,{date:key,revenue:0,expenses:0});return days.get(key)!;};
 const totals={website:0,shop:0,extraIncome:0,revenue:0,cost:0,expenses:0,profit:0,units:0,websiteOrders:0,shopSales:0};
 const top=new Map<string,Row>(),customers=new Map<string,Row>(),sources:Record<string,number>={},expenseSources:Record<string,number>={};
 const selected=rows.filter(r=>inRange(r.time));
 for(const r of selected){totals.revenue+=r.amount;totals.cost+=r.cost;totals.units+=r.quantity;totals[r.source==='الموقع'?'website':'shop']+=r.amount;sources[r.source]=(sources[r.source]||0)+r.amount;const m=month(r.time);m.revenue+=r.amount;m.cost+=r.cost;day(r.time).revenue+=r.amount;const t=top.get(r.key)||{name:r.name,quantity:0,amount:0};t.quantity+=r.quantity;t.amount+=r.amount;top.set(r.key,t);if(r.customer){const c=customers.get(r.customer)||{name:r.customerName,amount:0};c.amount+=r.amount;customers.set(r.customer,c);}}
 totals.websiteOrders=new Set(selected.filter(r=>r.source==='الموقع').map(r=>r.orderId)).size;
 totals.shopSales=sales.filter(s=>inRange(s.created_at)).length;
 for(const l of ledger.filter(l=>!l.deleted_at&&inRange(l.occurred_at))){const m=month(l.occurred_at),d=day(l.occurred_at);if(l.kind==='income'){totals.extraIncome+=l.amount;totals.revenue+=l.amount;m.revenue+=l.amount;d.revenue+=l.amount;sources[l.category]=(sources[l.category]||0)+l.amount;}else{totals.expenses+=l.amount;m.expenses+=l.amount;d.expenses+=l.amount;expenseSources[l.category]=(expenseSources[l.category]||0)+l.amount;}}
 totals.profit=totals.revenue-totals.cost-totals.expenses;
 // Include empty months in the selected period, up to the supported 10-year range.
 for(let cursor=from.slice(0,7);cursor<=to.slice(0,7);){if(!months.has(cursor))months.set(cursor,{month:cursor,revenue:0,cost:0,expenses:0,profit:0});const [y,m]=cursor.split('-').map(Number);cursor=`${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}`;}
 const comparison=[...months.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(m=>({...m,profit:m.revenue-m.cost-m.expenses}));
 const rank=(values:Row[],key:string)=>values.sort((a,b)=>b[key]-a[key]).slice(0,10);
 return {inventory,totals,topSold:rank([...top.values()],'quantity'),topRevenue:rank([...top.values()],'amount'),topDemand:rank([...demand.values()],'quantity'),customers:rank([...customers.values()],'amount'),sources,expenseSources,months:comparison,days:[...days.values()].sort((a,b)=>a.date.localeCompare(b.date)),bestMonth:rank([...comparison],'revenue')[0]||null,ledger:ledger.filter(l=>!l.deleted_at&&inRange(l.occurred_at)).sort((a,b)=>b.occurred_at-a.occurred_at)};
}
