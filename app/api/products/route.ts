import {getDiscountPricing} from '@/lib/discount-config';
import { getDb } from "@/db";
import { products, variants, variantImages } from "@/db/schema";
import { desc, eq, or } from "drizzle-orm";
import {normalizeBarcode} from "@/lib/product-barcode";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  const admin = new URL(req.url).searchParams.get("admin") === "1" && !!(await requireAdmin());
  const db = getDb();
  const pricing = await getDiscountPricing();
  const [ps,vs,imgs] = await Promise.all([
    admin ? db.select().from(products).orderBy(desc(products.createdAt)) : db.select().from(products).where(eq(products.active,true)).orderBy(desc(products.createdAt)),
    db.select().from(variants),db.select().from(variantImages)
  ]);
  const imagesByVariant=new Map<number,typeof imgs>();
  for(const image of imgs){const list=imagesByVariant.get(image.variantId)||[];list.push(image);imagesByVariant.set(image.variantId,list);}
  const variantsByProduct=new Map<number,Array<(typeof vs)[number]&{images:typeof imgs}>>();
  for(const variant of vs){const list=variantsByProduct.get(variant.productId)||[];list.push({...variant,images:imagesByVariant.get(variant.id)||[]});variantsByProduct.set(variant.productId,list);}
  return Response.json({products:ps.map(p=>{const price=pricing(p);return {...p,...price,...(!admin?{price:price.salePrice,oldPrice:price.originalPrice,offer:p.offer||price.discountPercent>0}:{}),variants:variantsByProduct.get(p.id)||[]};})});

}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "غير مخول" }, { status: 401 });
  const x = await req.json(), sku = String(x.sku || `ALB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`).trim();
  if (!x.name || !sku || !Number.isFinite(+x.price) || +x.price < 0) return Response.json({ error: "يرجى إدخال اسم المنتج وكود المنتج وسعر صحيح" }, { status: 400 });
  let barcode:string|null;try{barcode=normalizeBarcode(x.barcode)}catch{return Response.json({error:"الباركود غير صالح"},{status:400})}
  const db = getDb(), [existing] = await db.select().from(products).where(or(eq(products.sku,sku),eq(products.barcode,sku))).limit(1);
  if(barcode){const [duplicate]=await db.select({id:products.id}).from(products).where(or(eq(products.barcode,barcode),eq(products.sku,barcode))).limit(1);if(duplicate)return Response.json({error:"الباركود مستخدم لمنتج آخر"},{status:409});}
  if (existing) return Response.json({ error: "كود المنتج مستخدم لمنتج آخر" }, { status: 409 });
  const now = Date.now();
  const inserted = await db.insert(products).values({ barcode, name: x.name, slug: x.slug || `product-${now}`, sku, price: +x.price, cost: Math.max(0, +x.cost || 0), oldPrice: x.oldPrice ? +x.oldPrice : null, categoryId: x.categoryId ? +x.categoryId : null, shortDescription: x.shortDescription || null, description: x.description || null, gender: x.gender || null, featured: !!x.featured, newArrival: !!x.newArrival, offer: !!x.offer, bestSeller: !!x.bestSeller, active: true, createdAt: now, updatedAt: now }).returning().catch(()=>null);
  if(!inserted?.length)return Response.json({error:"تعذر حفظ المنتج؛ تأكد أن الكود والباركود غير مستخدمين"},{status:409});
  const [p]=inserted;
  for (const [n, v] of (x.variants || []).entries()) {
    const [saved] = await db.insert(variants).values({ productId: p.id, colorName: v.colorName || null, colorHex: v.colorHex || null, size: v.size || null, age: v.age || null, stock: Math.max(0, +v.stock || 0), active: true, sortOrder: n }).returning();
    for (const [j, img] of (v.images || []).entries()) await db.insert(variantImages).values({ variantId: saved.id, imageUrl: img.url, objectKey: img.key || null, alt: `${p.name} - ${v.colorName || "المنتج"}`, sortOrder: j, isMain: j === 0 });
  }
  return Response.json({ product: p }, { status: 201 });
}
