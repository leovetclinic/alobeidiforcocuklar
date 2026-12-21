import {getDiscountPricing} from '@/lib/discount-config';
import { env } from 'cloudflare:workers';
import { requireAdmin } from '@/lib/auth';
export async function GET(req:Request) {
 if (!await requireAdmin()) return Response.json({error:'غير مخول'},{status:401});
 const day=new URL(req.url).searchParams.get('day');
 if(day&&!/^\d{4}-\d{2}-\d{2}$/.test(day))return Response.json({error:'تاريخ غير صحيح'},{status:400});
 const start=day?Date.parse(day+'T00:00:00+03:00'):0;
 const {results}=day?await env.DB.prepare('SELECT * FROM shop_sales WHERE created_at>=? AND created_at<? ORDER BY created_at DESC').bind(start,start+86400000).all():await env.DB.prepare('SELECT * FROM shop_sales ORDER BY created_at DESC LIMIT 100').all();
 return Response.json({sales:results.map((s:any)=>({...s,items:JSON.parse(s.items)}))});
}
export async function POST(req:Request) {
 if (!await requireAdmin()) return Response.json({error:'غير مخول'},{status:401});
 const x=await req.json();
 if(typeof x.id!=='string'||!/^[-a-zA-Z0-9]{10,80}$/.test(x.id)||!Array.isArray(x.items)||!x.items.length||x.items.length>100) return Response.json({error:'قائمة البيع غير صحيحة'},{status:400});
 const occurredAt=x.occurredAt===undefined?Date.now():Number(x.occurredAt);
 if(!Number.isSafeInteger(occurredAt)||occurredAt<1577836800000||occurredAt>Date.now()+300000)return Response.json({error:"تاريخ البيع غير صحيح، راجع ساعة الجهاز"},{status:400});
 const existing=await env.DB.prepare('SELECT id FROM shop_sales WHERE id=?').bind(x.id).first();
 if(existing)return Response.json({ok:true,id:x.id});
 const quantities=new Map<number,number>();
 for(const item of x.items){if(!Number.isSafeInteger(item.variantId)||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>10000)return Response.json({error:'كمية غير صحيحة'},{status:400});quantities.set(item.variantId,(quantities.get(item.variantId)||0)+item.quantity);}
 const items=[];const pricing=await getDiscountPricing();
 for(const [id,quantity] of quantities){
 const row:any=await env.DB.prepare('SELECT v.id,v.stock,v.color_name,v.size,p.id AS product_id,p.category_id,p.name,p.sku,p.price,p.cost,(SELECT vi.image_url FROM variant_images vi WHERE vi.variant_id=v.id ORDER BY vi.is_main DESC,vi.sort_order,vi.id LIMIT 1) AS image_url FROM variants v JOIN products p ON p.id=v.product_id WHERE v.id=? AND v.active=1 AND p.active=1').bind(id).first();
 if(!row||row.stock<quantity)return Response.json({error:'المخزون غير كافٍ، حدّث القائمة وراجع الكميات'},{status:409});
 const original=x.items.find((i:any)=>i.variantId===id);
 const price=original.unitPrice===undefined?pricing({id:row.product_id,categoryId:row.category_id,price:row.price}).salePrice:Number(original.unitPrice),cost=original.unitCost===undefined?row.cost:Number(original.unitCost);
 if(!Number.isFinite(price)||price<0||price>100000000||!Number.isFinite(cost)||cost<0||cost>100000000)return Response.json({error:'سعر البيع غير صحيح'},{status:400});
 items.push({...row,price,cost,quantity});
 }
 const total=items.reduce((s,i)=>s+i.price*i.quantity,0);
 try {
 await env.DB.batch([
 env.DB.prepare('INSERT INTO shop_sales(id,total,items,created_at) VALUES(?,?,?,?)').bind(x.id,total,JSON.stringify(items),occurredAt),
 ...items.map(i=>env.DB.prepare('INSERT INTO shop_sale_items(sale_id,variant_id,quantity) VALUES(?,?,?)').bind(x.id,i.id,i.quantity))
 ]);
 return Response.json({ok:true,id:x.id,total});
 } catch {
 if(await env.DB.prepare('SELECT id FROM shop_sales WHERE id=?').bind(x.id).first())return Response.json({ok:true,id:x.id});
 return Response.json({error:'لم يتم تسجيل البيع. راجع المخزون وأعد المحاولة'},{status:409});
 }
}

export async function DELETE(req:Request) {
 if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});
 const id=new URL(req.url).searchParams.get('id');
 if(!id)return Response.json({error:'معرّف البيع مطلوب'},{status:400});
 await env.DB.batch([
 env.DB.prepare('DELETE FROM shop_sale_items WHERE sale_id=?').bind(id),
 env.DB.prepare('DELETE FROM shop_sales WHERE id=?').bind(id)
 ]);
 return Response.json({ok:true});
}
