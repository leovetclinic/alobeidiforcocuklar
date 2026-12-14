import re,sqlite3,unittest
from pathlib import Path
SOURCE=Path('lib/undo-order-purchase.ts').read_text()
UNDO=re.findall(r'`([^`]+)`',SOURCE.split('export const UNDO_ORDER_PURCHASE_SQL = [')[1].split('];')[0])
CONFIRM=re.findall(r'`([^`]+)`',SOURCE.split('export const CONFIRM_ORDER_DELIVERY_SQL = [')[1].split('];')[0])
class UndoPurchase(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:')
  self.db.executescript('''CREATE TABLE variants(id INTEGER PRIMARY KEY,stock INTEGER);CREATE TABLE orders(id INTEGER PRIMARY KEY,status TEXT,inventory_applied INTEGER,approved_at INTEGER,shipping_at INTEGER,delivered_at INTEGER);CREATE TABLE order_items(id INTEGER PRIMARY KEY,order_id INTEGER,variant_id INTEGER,quantity INTEGER,status TEXT,inventory_applied INTEGER,approved_at INTEGER);
INSERT INTO variants VALUES(1,7),(2,4),(3,8);INSERT INTO orders VALUES(1,'delivered',1,10,20,30),(2,'delivered',1,10,20,30);
INSERT INTO order_items VALUES(1,1,1,2,'approved',1,10),(2,1,1,1,'approved',1,10),(3,1,2,1,'approved',1,10),(4,1,3,2,'rejected',0,NULL),(5,2,1,5,'approved',1,10);''')
 def undo(self):
  with self.db:
   for sql in UNDO:self.db.execute(sql,(1,)*sql.count('?'))
 def confirm(self):
  with self.db:
   for index,sql in enumerate(CONFIRM):self.db.execute(sql,(99,1) if index==3 else (1,)*sql.count('?'))
 def stocks(self):return self.db.execute('SELECT stock FROM variants ORDER BY id').fetchall()
 def test_undo_returns_one_step_and_keeps_item_decisions(self):
  self.undo();self.undo();self.undo()
  self.assertEqual(self.stocks(),[(10,),(5,),(8,)])
  self.assertEqual(self.db.execute('SELECT status,inventory_applied,approved_at,shipping_at,delivered_at FROM orders WHERE id=1').fetchone(),('shipping',0,10,20,None))
  self.assertEqual(self.db.execute('SELECT status,inventory_applied FROM order_items WHERE order_id=1 ORDER BY id').fetchall(),[('approved',0)]*3+[('rejected',0)])
  self.assertEqual(self.db.execute('SELECT inventory_applied FROM order_items WHERE order_id=2').fetchone(),(1,))
 def test_whole_undo_rolls_back_if_any_statement_fails(self):
  self.db.execute("CREATE TRIGGER fail_undo BEFORE UPDATE ON orders WHEN NEW.status='shipping' BEGIN SELECT RAISE(ABORT,'fail'); END")
  with self.assertRaises(sqlite3.IntegrityError):self.undo()
  self.assertEqual(self.stocks(),[(7,),(4,),(8,)])
  self.assertEqual(self.db.execute('SELECT inventory_applied FROM order_items WHERE id=1').fetchone(),(1,))
 def test_confirm_again_and_retries_deduct_exactly_once(self):
  self.undo();self.confirm();self.confirm()
  self.assertEqual(self.stocks(),[(7,),(4,),(8,)])
  self.assertEqual(self.db.execute('SELECT status,inventory_applied,delivered_at FROM orders WHERE id=1').fetchone(),('delivered',1,99))
  self.undo();self.assertEqual(self.stocks(),[(10,),(5,),(8,)])
 def test_insufficient_stock_does_not_partially_confirm(self):
  self.undo();self.db.execute('UPDATE variants SET stock=0 WHERE id=2');self.db.commit();self.confirm()
  self.assertEqual(self.stocks(),[(10,),(0,),(8,)])
  self.assertEqual(self.db.execute('SELECT status FROM orders WHERE id=1').fetchone(),('shipping',))
  self.assertEqual(self.db.execute('SELECT sum(inventory_applied) FROM order_items WHERE order_id=1').fetchone(),(0,))
 def test_first_delivery_of_already_deducted_order_does_not_deduct_again(self):
  self.db.execute("UPDATE orders SET status='shipping' WHERE id=1");self.db.commit();self.confirm()
  self.assertEqual(self.stocks(),[(7,),(4,),(8,)])
if __name__=='__main__':unittest.main()
