// A D1 batch is atomic. Changing the order status removes the guard for retries.
export const UNDO_ORDER_PURCHASE_SQL = [
 `UPDATE variants SET stock = stock + COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id = ? AND inventory_applied = 1 AND variant_id = variants.id), 0)
  WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status IN ('shipping', 'delivered'))
  AND id IN (SELECT variant_id FROM order_items WHERE order_id = ? AND inventory_applied = 1)`,
 `UPDATE order_items SET status = 'pending', inventory_applied = 0, approved_at = NULL
  WHERE order_id = ? AND inventory_applied = 1
  AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status IN ('shipping', 'delivered'))`,
 `UPDATE orders SET status = 'pending', inventory_applied = 0, approved_at = NULL, shipping_at = NULL, delivered_at = NULL
  WHERE id = ? AND status IN ('shipping', 'delivered')`,
];
export async function undoOrderPurchase(db:{prepare:(query:string)=>any;batch:(statements:any[])=>Promise<unknown>},id:number){
 const missing=await db.prepare(`SELECT i.id FROM order_items i LEFT JOIN variants v ON v.id = i.variant_id WHERE i.order_id = ? AND i.inventory_applied = 1 AND v.id IS NULL LIMIT 1`).bind(id).first();
 if(missing)throw Error('أحد المنتجات المؤكدة لم يعد موجوداً بالمخزن. استعد المنتج أولاً حتى نرجع كميته بشكل صحيح.');
 await db.batch([
  db.prepare(UNDO_ORDER_PURCHASE_SQL[0]).bind(id,id,id),
  db.prepare(UNDO_ORDER_PURCHASE_SQL[1]).bind(id,id),
  db.prepare(UNDO_ORDER_PURCHASE_SQL[2]).bind(id),
 ]);
}
