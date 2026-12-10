import {getDb} from '@/db';
import {categories,settings} from '@/db/schema';
import {eq} from 'drizzle-orm';
import {parseDiscountRules,discountPricing} from './discounts';
export async function getDiscountPricing(){const db=getDb();const [rows,cats]=await Promise.all([db.select().from(settings).where(eq(settings.key,'discountRules')),db.select({id:categories.id,parentId:categories.parentId}).from(categories)]);return discountPricing(parseDiscountRules(rows[0]?.value),cats);}
