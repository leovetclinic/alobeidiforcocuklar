import {z} from "zod";

const id=z.number().int().positive().safe();
const integer=z.number().int().safe();
const quantity=integer.nonnegative();
const text=z.string();
const optional=text.nullable();
const named=text.min(1);
const base={id,name:named,slug:named,active:z.boolean()};
export const catalogBackup=z.object({
  format:z.literal("alobeidi-catalog"), version:z.literal(1), exportedAt:z.string(),
  categories:z.array(z.object({...base,icon:text,imageUrl:optional,displayShape:text,displayMode:text,parentId:id.nullable(),sortOrder:integer})),
  products:z.array(z.object({...base,sku:named,barcode:text.max(256).nullable().optional(),categoryId:id.nullable(),shortDescription:optional,description:optional,notes:optional,price:quantity,cost:quantity,oldPrice:integer.nullable(),gender:optional,featured:z.boolean(),newArrival:z.boolean(),offer:z.boolean(),bestSeller:z.boolean(),attributes:z.record(text).nullable(),createdAt:integer,updatedAt:integer})),
  variants:z.array(z.object({id,productId:id,colorName:optional,colorHex:optional,size:optional,age:optional,stock:quantity,priceOverride:integer.nullable(),active:z.boolean(),sortOrder:integer})),
  images:z.array(z.object({id,variantId:id,imageUrl:named,objectKey:optional,alt:optional,sortOrder:integer,isMain:z.boolean()})),
}).superRefine((data,ctx)=>{
  const unique=(rows:{id:number}[])=>new Set(rows.map(row=>row.id));
  const cats=unique(data.categories), products=unique(data.products), variants=unique(data.variants);
  if(cats.size!==data.categories.length || products.size!==data.products.length ||
    variants.size!==data.variants.length || unique(data.images).size!==data.images.length ||
    new Set(data.products.map(p=>p.sku)).size!==products.size ||
    new Set(data.products.map(p=>p.barcode).filter(Boolean)).size!==data.products.filter(p=>p.barcode).length ||
    new Set(data.products.map(p=>p.slug)).size!==products.size ||
    new Set(data.categories.map(c=>c.slug)).size!==cats.size ||
    data.categories.some(c=>c.parentId!==null&&!cats.has(c.parentId)) ||
    data.products.some(p=>p.categoryId!==null&&!cats.has(p.categoryId)) ||
    data.variants.some(v=>!products.has(v.productId)) || data.images.some(i=>!variants.has(i.variantId))) {
    ctx.addIssue({code:"custom",message:"ملف النسخة يحتوي أرقاماً مكررة أو روابط ناقصة بين المنتجات والأقسام."});
  }
});

export type CatalogBackup=z.infer<typeof catalogBackup>;

export function catalogCsv(data:CatalogBackup) {
  const cell=(value:unknown)=>{
    let v=value==null?"":typeof value==="object"?JSON.stringify(value):String(value);
    if(typeof value==="string"&&/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(v))v="'"+v;
    return '"'+v.replaceAll('"','""')+'"';
  };
  const headers=["رقم المنتج (QR)","SKU","الباركود","الاسم","القسم","سعر البيع","الكلفة","السعر القديم","رقم الخيار","اللون","كود اللون","القياس","العمر","الكمية","سعر الخيار","ظاهر","وصف مختصر","الوصف","الملاحظات","الخصائص","الصور"];
  const categories=new Map(data.categories.map(c=>[c.id,c.name]));
  const rows=data.products.flatMap(p=>{
    const options=data.variants.filter(v=>v.productId===p.id);
    return (options.length?options:[null]).map(v=>[
      p.id,p.sku,p.barcode,p.name,p.categoryId===null?"":categories.get(p.categoryId),p.price,p.cost,p.oldPrice,
      v?.id,v?.colorName,v?.colorHex,v?.size,v?.age,v?.stock,v?.priceOverride,p.active?"نعم":"لا",
      p.shortDescription,p.description,p.notes,p.attributes,data.images.filter(i=>i.variantId===v?.id).map(i=>i.imageUrl).join(" | "),
    ]);
  });
  return "\uFEFF"+[headers,...rows].map(row=>row.map(cell).join(",")).join("\r\n");
}
