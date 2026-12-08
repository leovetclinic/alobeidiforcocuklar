import {env} from 'cloudflare:workers';
import {getDb} from '@/db';
import {products,variants,orders,orderItems} from '@/db/schema';
import {requireAdmin} from '@/lib/auth';
import {summarizeStore,baghdadDate} from '@/lib/store-statistics';
export async function GET(req:Request){
 if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});
 const q=new URL(req.url).searchParams,today=baghdadDate(Date.now()),from=q.get('from')||today.slice(0,7)+'-01',to=q.get('to')||today;
 const valid=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 if(!valid(from)||!valid(to)||from>to||Date.parse(to)-Date.parse(from)>3660*86400000)return Response.json({error:'اختر فترة صحيحة لا تتجاوز عشر سنوات'},{status:400});
 const db=getDb();const [ps,vs,os,is,ss,ls,first]=await Promise.all([db.select().from(products),db.select().from(variants),db.select().from(orders),db.select().from(orderItems),env.DB.prepare('SELECT * FROM shop_sales').all(),env.DB.prepare('SELECT * FROM financial_entries WHERE deleted_at IS NULL').all(),env.DB.prepare('SELECT MIN(t) AS t FROM (SELECT created_at AS t FROM orders UNION ALL SELECT created_at FROM shop_sales UNION ALL SELECT occurred_at FROM financial_entries)').first()]);
 return Response.json({...summarizeStore({products:ps,variants:vs,orders:os,orderItems:is,sales:ss.results,ledger:ls.results,from,to}),firstDate:(first as any)?.t?baghdadDate(Number((first as any).t)):today,from,to},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(req:Request){
 if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});
 const x=await req.json();const amount=Number(x.amount),time=Date.parse(String(x.date)+'T12:00:00+03:00');
 if(!['income','expense'].includes(x.kind)||!String(x.category||'').trim()||!Number.isSafeInteger(amount)||amount<=0||!Number.isFinite(time)||(!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date))||baghdadDate(time)!==x.date))return Response.json({error:'أدخل المصدر والمبلغ والتاريخ بشكل صحيح'},{status:400});
 const id=typeof x.id==='string'&&/^[a-zA-Z0-9-]{10,80}$/.test(x.id)?x.id:null;if(!id)return Response.json({error:'معرّف غير صحيح'},{status:400});
 await env.DB.prepare('INSERT INTO financial_entries(id,kind,category,description,amount,occurred_at,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,x.kind,String(x.category).trim().slice(0,120),String(x.description||'').slice(0,500),amount,time,Date.now()).run();
 return Response.json({ok:true});
}
export async function DELETE(req:Request){if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});const id=new URL(req.url).searchParams.get('id');if(!id)return Response.json({error:'معرّف مطلوب'},{status:400});await env.DB.prepare('UPDATE financial_entries SET deleted_at=? WHERE id=? AND deleted_at IS NULL').bind(Date.now(),id).run();return Response.json({ok:true});}
