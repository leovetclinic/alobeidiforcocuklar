import sqlite3, unittest
from pathlib import Path
class ShopStock(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:')
  self.db.execute('CREATE TABLE variants(id INTEGER PRIMARY KEY, stock INTEGER, active INTEGER)')
  self.db.executemany('INSERT INTO variants VALUES(?,?,1)',[(1,3),(2,1)])
  self.db.executescript(Path('drizzle/0009_shop_sales.sql').read_text())
 def sale(self,key,items):
  with self.db:
   self.db.execute('INSERT INTO shop_sales VALUES(?,0,?,0)',(key,'[]'))
   for vid,qty in items:self.db.execute('INSERT INTO shop_sale_items VALUES(?,?,?)',(key,vid,qty))
 def test_cancel_restores_once(self):
  self.db.executescript(Path('drizzle/0010_shop_sale_restore.sql').read_text())
  self.sale('a',[(1,2),(2,1)])
  for _ in range(2):
   with self.db:
    self.db.execute('DELETE FROM shop_sale_items WHERE sale_id=?',('a',))
    self.db.execute('DELETE FROM shop_sales WHERE id=?',('a',))
  self.assertEqual(self.db.execute('SELECT stock FROM variants ORDER BY id').fetchall(),[(3,),(1,)])
 def test_multi_item_sale(self):
  self.sale('a',[(1,2),(2,1)])
  self.assertEqual(self.db.execute('SELECT stock FROM variants ORDER BY id').fetchall(),[(1,),(0,)])
 def test_rollback_whole_sale_on_shortage(self):
  with self.assertRaises(sqlite3.IntegrityError):self.sale('a',[(1,2),(2,2)])
  self.assertEqual(self.db.execute('SELECT stock FROM variants ORDER BY id').fetchall(),[(3,),(1,)])
  self.assertEqual(self.db.execute('SELECT count(*) FROM shop_sales').fetchone()[0],0)
 def test_duplicate_cannot_deduct_twice(self):
  self.sale('a',[(1,1)])
  with self.assertRaises(sqlite3.IntegrityError):self.sale('a',[(1,1)])
  self.assertEqual(self.db.execute('SELECT stock FROM variants WHERE id=1').fetchone()[0],2)
 def test_deleted_variant(self):
  with self.assertRaises(sqlite3.IntegrityError):self.sale('a',[(99,1)])
if __name__=='__main__':unittest.main()
