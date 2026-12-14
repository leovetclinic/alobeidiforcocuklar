// Each D1 batch is a single transaction; guarded status changes make retries safe.
export const UNDO_ORDER_PURCHASE_SQL = [
 `UPDATE variants SET stock = stock + COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id = ? AND inventory_applied = 1 AND variant_id = variants.id), 0)
  WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'delivered')
  AND id IN (SELECT variant_id FROM order_items WHERE order_id = ? AND inventory_applied = 1)`,
 `UPDATE order_items SET inventory_applied = 0
  WHERE order_id = ? AND inventory_applied = 1
  AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'delivered')`,
 `UPDATE orders SET status = 'shipping', inventory_applied = 0, delivered_at = NULL
  WHERE id = ? AND status = 'delivered'`,
];
export const CONFIRM_ORDER_DELIVERY_SQL = [
 `UPDATE orders SET status = 'confirming_delivery' WHERE id = ? AND status = 'shipping'
  AND NOT EXISTS (SELECT 1 FROM (SELECT variant_id, SUM(quantity) AS needed FROM order_items WHERE order_id = ? AND status = 'approved' AND inventory_applied = 0 GROUP BY variant_id) i LEFT JOIN variants v ON v.id = i.variant_id WHERE v.id IS NULL OR v.stock < i.needed)`,
 `UPDATE variants SET stock = stock - COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id = ? AND status = 'approved' AND inventory_applied = 0 AND variant_id = variants.id), 0)
  WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'confirming_delivery')
  AND id IN (SELECT variant_id FROM order_items WHERE order_id = ? AND status = 'approved' AND inventory_applied = 0)`,
 `UPDATE order_items SET inventory_applied = 1 WHERE order_id = ? AND status = 'approved' AND inventory_applied = 0
  AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'confirming_delivery')`,
 `UPDATE orders SET status = 'delivered', inventory_applied = 1, delivered_at = ? WHERE id = ? AND status = 'confirming_delivery'`,
];
type Database={prepare:(query:string)=>any;batch:(statements:any[])=>Promise<unknown>};
export async function undoOrderPurchase(db:Database,id:number){
 const missing=await db.prepare(`SELECT i.id, i.product_id, i.product_name, i.color_name, i.size, i.age FROM order_items i LEFT JOIN variants v ON v.id = i.variant_id WHERE i.order_id = ? AND i.inventory_applied = 1 AND v.id IS NULL`).bind(id).all();
 const repairs=[];
 for(const item of missing.results||[]){
  const matches=await db.prepare(`SELECT id FROM variants WHERE product_id = ? AND TRIM(COALESCE(color_name,'')) = ? AND TRIM(COALESCE(size,'')) = ? AND TRIM(COALESCE(age,'')) = ? LIMIT 2`).bind(item.product_id,(item.color_name||'').trim(),(item.size||'').trim(),(item.age||'').trim()).all();
  if(matches.results?.length!==1)throw Error(`تعذر مطابقة «${item.product_name}» مع المخزن بعد تعديل المنتج. لم تتغير كميات الطلب. تأكد من وجود نفس اللون والقياس والعمر بالمخزن.`);
  repairs.push(db.prepare(`UPDATE order_items SET variant_id = ? WHERE id = ? AND order_id = ? AND inventory_applied = 1 AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'delivered')`).bind(matches.results[0].id,item.id,id,id));
 }
 await db.batch([...repairs,db.prepare(UNDO_ORDER_PURCHASE_SQL[0]).bind(id,id,id),db.prepare(UNDO_ORDER_PURCHASE_SQL[1]).bind(id,id),db.prepare(UNDO_ORDER_PURCHASE_SQL[2]).bind(id)]);
}
export async function confirmOrderDelivery(db:Database,id:number){
 const result=await db.batch([
  db.prepare(CONFIRM_ORDER_DELIVERY_SQL[0]).bind(id,id),
  db.prepare(CONFIRM_ORDER_DELIVERY_SQL[1]).bind(id,id,id),
  db.prepare(CONFIRM_ORDER_DELIVERY_SQL[2]).bind(id,id),
  db.prepare(CONFIRM_ORDER_DELIVERY_SQL[3]).bind(Date.now(),id),
 ]);
 return ((result as any[])[0]?.meta?.changes||0)>0;
}
