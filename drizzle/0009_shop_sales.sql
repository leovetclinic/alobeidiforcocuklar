CREATE TABLE IF NOT EXISTS shop_sales (id TEXT PRIMARY KEY, total INTEGER NOT NULL, items TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS shop_sale_items (sale_id TEXT NOT NULL REFERENCES shop_sales(id), variant_id INTEGER NOT NULL, quantity INTEGER NOT NULL CHECK(quantity > 0), PRIMARY KEY(sale_id, variant_id));
CREATE TRIGGER IF NOT EXISTS shop_sale_stock BEFORE INSERT ON shop_sale_items BEGIN
 UPDATE variants SET stock = stock - NEW.quantity WHERE id = NEW.variant_id AND active = 1 AND stock >= NEW.quantity;
 SELECT CASE WHEN changes() != 1 THEN RAISE(ABORT, 'INSUFFICIENT_STOCK') END;
END;
