import {env} from "cloudflare:workers";
import {getTableColumns,getTableName} from "drizzle-orm";
import {getDb} from "@/db";
import {categories,products,variants,variantImages} from "@/db/schema";
import {requireAdmin} from "@/lib/auth";
import {catalogBackup,catalogCsv} from "@/lib/catalog-backup";

export const dynamic = "force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});

async function snapshot(){
  const db=getDb();
  const [c,p,v,i]=await db.batch([db.select().from(categories),db.select().from(products),db.select().from(variants),db.select().from(variantImages)]);
  return {format:"alobeidi-catalog",version:1,exportedAt:new Date().toISOString(),categories:c,products:p,variants:v,images:i} as const;
}

export async function GET(req:Request){
  if(!await requireAdmin())return reply({error:"غير مخول"},401);
  try{
    const data=await snapshot();
    if(new URL(req.url).searchParams.get("format")==="csv"){
      return new Response(catalogCsv(data),{headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="alobeidi-products.csv"'}});
    }
    return reply(data);
  }catch{return reply({error:"تعذّر تجهيز نسخة المنتجات."},500);}
}

export async function POST(req:Request){
  if(!await requireAdmin())return reply({error:"غير مخول"},401);
  try{
    const payload=await req.text();
    if(new TextEncoder().encode(payload).length>12_000_000)return reply({error:"بيانات المنتجات أكبر من الحد المدعوم."},413);
    const parsed=catalogBackup.safeParse(JSON.parse(payload));
    if(!parsed.success)return reply({error:"ملف الاسترجاع غير صالح أو من إصدار مختلف."},400);
    const data=parsed.data,current=await snapshot();
    const clashes=<T extends {id:number}>(saved:T[],live:T[],same:(a:T,b:T)=>boolean)=>{
      const byId=new Map(live.map(row=>[row.id,row]));
      return saved.some(row=>{const match=byId.get(row.id);return match&&!same(row,match);});
    };
    if(clashes(data.categories,current.categories,(a,b)=>a.slug===b.slug)||
      clashes(data.products,current.products,(a,b)=>a.sku===b.sku)||
      clashes(data.variants,current.variants,(a,b)=>a.productId===b.productId)||
      clashes(data.images,current.images,(a,b)=>a.variantId===b.variantId)){
      return reply({error:"أرقام النسخة تتعارض مع سجل مختلف موجود بالموقع. ما تغير أي منتج."},409);
    }

    const statements:D1PreparedStatement[]=[];
    function upsert(table:typeof categories|typeof products|typeof variants|typeof variantImages, rows:object[]){
      const columns=Object.entries(getTableColumns(table));
      const names=columns.map(([,column])=>'"'+column.name+'"');
      const values=columns.map(([key])=>"json_extract(value, '$."+key+"')");
      const assignments=names.filter(name=>name!=='"id"').map(name=>name+"=excluded."+name);
      const sql="INSERT INTO "+getTableName(table)+" ("+names.join(",")+") SELECT "+values.join(",")+" FROM json_each(?) WHERE 1 ON CONFLICT(id) DO UPDATE SET "+assignments.join(",");
      for(let offset=0;offset<rows.length;offset+=50)statements.push(env.DB.prepare(sql).bind(JSON.stringify(rows.slice(offset,offset+50))));
    }
    upsert(categories,data.categories);
    const currentBarcodes=new Map(current.products.map(p=>[p.id,p.barcode]));
    upsert(products,data.products.map(p=>({...p,barcode:p.barcode===undefined?currentBarcodes.get(p.id)??null:p.barcode})));
    upsert(variants,data.variants);
    upsert(variantImages,data.images);
    if(statements.length)await env.DB.batch(statements);
    return reply({products:data.products.length,variants:data.variants.length});
  }catch(error){
    if(error instanceof SyntaxError)return reply({error:"ملف الاسترجاع غير صالح."},400);
    return reply({error:"تعذّر الاسترجاع. تأكد من توافق الأكواد مع المنتجات الموجودة؛ لم تُحفظ تغييرات بالكتالوج."},409);
  }
}
