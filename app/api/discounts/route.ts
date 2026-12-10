import {getDb} from '@/db';
import {settings} from '@/db/schema';
import {requireAdmin} from '@/lib/auth';
import {eq} from 'drizzle-orm';
import {parseDiscountRules,validateDiscountRules} from '@/lib/discounts';
export async function GET(){if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});const [row]=await getDb().select().from(settings).where(eq(settings.key,'discountRules'));return Response.json({rules:parseDiscountRules(row?.value)},{headers:{'Cache-Control':'no-store'}});}
export async function PUT(req:Request){if(!await requireAdmin())return Response.json({error:'غير مخول'},{status:401});try{const rules=validateDiscountRules((await req.json()).rules),value=JSON.stringify(rules);await getDb().insert(settings).values({key:'discountRules',value,updatedAt:Date.now()}).onConflictDoUpdate({target:settings.key,set:{value,updatedAt:Date.now()}});return Response.json({ok:true,rules});}catch(e){return Response.json({error:e instanceof Error?e.message:'تعذر حفظ الخصم'},{status:400});}}
