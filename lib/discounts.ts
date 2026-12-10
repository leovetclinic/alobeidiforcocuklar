export type DiscountRule={id:string;name:string;percent:number;scope:'all'|'categories'|'products';categoryIds:number[];productIds:number[];enabled:boolean};
export function validateDiscountRules(input:unknown):DiscountRule[]{
 if(!Array.isArray(input)||input.length>50)throw Error('يمكن حفظ 50 خصماً كحد أقصى');
 return input.map((r:any)=>{
  const ids=(a:any)=>{if(!Array.isArray(a)||a.length>2000||a.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('اختيار المنتجات أو الأقسام غير صحيح');return [...new Set<number>(a)];};
  if(!r||typeof r.id!=='string'||!r.id||r.id.length>80||!Number.isFinite(r.percent)||r.percent<=0||r.percent>100||!['all','categories','products'].includes(r.scope))throw Error('أدخل نسبة خصم أكبر من صفر ولغاية 100');
  const categoryIds=ids(r.categoryIds||[]),productIds=ids(r.productIds||[]);
  if(r.scope==='categories'&&!categoryIds.length||r.scope==='products'&&!productIds.length)throw Error('حدد المنتجات أو الأقسام المطلوبة');
  return {id:r.id,name:String(r.name||'خصم').slice(0,80),percent:r.percent,scope:r.scope,enabled:r.enabled!==false,categoryIds,productIds};
 });
}
export function parseDiscountRules(value:string|undefined):DiscountRule[]{try{return validateDiscountRules(JSON.parse(value||'[]'));}catch{return [];}}
export function discountPricing(rules:DiscountRule[],categories:{id:number;parentId?:number|null}[]){
 const parents=new Map(categories.map(c=>[c.id,c.parentId]));
 return (product:{id:number;categoryId?:number|null;price:number;oldPrice?:number|null})=>{
  const ancestry=new Set<number>();let cat=product.categoryId;
  while(cat&&!ancestry.has(cat)){ancestry.add(cat);cat=parents.get(cat);}
  const percent=rules.filter(r=>r.enabled&&(r.scope==='all'||r.scope==='products'&&r.productIds.includes(product.id)||r.scope==='categories'&&r.categoryIds.some(id=>ancestry.has(id)))).reduce((n,r)=>Math.max(n,r.percent),0);
  return {salePrice:Math.max(0,Math.round(product.price*(100-percent)/100)),discountPercent:percent,originalPrice:percent?product.price:product.oldPrice||null};
 };
}
