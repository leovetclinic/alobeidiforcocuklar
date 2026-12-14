import re, sqlite3, unittest
from pathlib import Path
SQL=re.findall(r'`([^`]+)`',Path('lib/undo-order-purchase.ts').read_text().split('export async')[0])
class UndoPurchase(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:')
  self.db.executescript('''CREATE TABLE variants(id INTEGER PRIMARY KEY,stock INTEGER);CREATE TABLE orders(id INTEGER PRIMARY KEY,status TEXT,inventory_applied INTEGER,approved_at INTEGER,shipping_at INTEGER,delivered_at INTEGER);CREATE TABLE order_items(id INTEGER PRIMARY KEY,order_id INTEGER,variant_id INTEGER,quantity INTEGER,status TEXT,inventory_applied INTEGER,approved_at INTEGER);
INSERT INTO variants VALUES(1,7),(2,4),(3,8);INSERT INTO orders VALUES(1,'delivered',1,10,20,30),(2,'delivered',1,10,20,30);
INSERT INTO order_items VALUES(1,1,1,2,'approved',1,10),(2,1,1,1,'approved',1,10),(3,1,2,1,'approved',1,10),(4,1,3,2,'rejected',0,NULL),(5,2,1,5,'approved',1,10);''')
 def undo(self):
  with self.db:
   for statement in SQL:self.db.execute(statement,(1,)*statement.count('?'))
 def stocks(self):return self.db.execute('SELECT stock FROM variants ORDER BY id').fetchall()
 def test_restore_and_retry_exactly_once(self):
  self.undo();self.undo();self.undo()
  self.assertEqual(self.stocks(),[(10,),(5,),(8,)])
  self.assertEqual(self.db.execute('SELECT status,inventory_applied,approved_at,shipping_at,delivered_at FROM orders WHERE id=1').fetchone(),('pending',0,None,None,None))
  self.assertEqual(self.db.execute('SELECT status,inventory_applied FROM order_items WHERE order_id=1 ORDER BY id').fetchall(),[('pending',0)]*3+[('rejected',0)])
  self.assertEqual(self.db.execute('SELECT inventory_applied FROM order_items WHERE order_id=2').fetchone(),(1,))
 def test_rollback_whole_reversal_if_any_statement_fails(self):
  self.db.execute("CREATE TRIGGER fail_undo BEFORE UPDATE ON orders WHEN NEW.status='pending' BEGIN SELECT RAISE(ABORT,'fail'); END")
  with self.assertRaises(sqlite3.IntegrityError):self.undo()
  self.assertEqual(self.stocks(),[(7,),(4,),(8,)])
  self.assertEqual(self.db.execute('SELECT inventory_applied FROM order_items WHERE id=1').fetchone(),(1,))
 def test_shipping_can_be_undone_and_confirmed_again(self):
  self.db.execute("UPDATE orders SET status='shipping' WHERE id=1");self.db.commit();self.undo()
  with self.db:
   self.db.execute('UPDATE variants SET stock=stock-3 WHERE id=1');self.db.execute('UPDATE variants SET stock=stock-1 WHERE id=2')
   self.db.execute("UPDATE order_items SET status='approved',inventory_applied=1 WHERE order_id=1 AND status='pending'");self.db.execute("UPDATE orders SET status='delivered',inventory_applied=1 WHERE id=1")
  self.undo();self.assertEqual(self.stocks(),[(10,),(5,),(8,)])
if __name__=='__main__':unittest.main()
