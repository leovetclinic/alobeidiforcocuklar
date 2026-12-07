CREATE TRIGGER IF NOT EXISTS shop_sale_restore AFTER DELETE ON shop_sale_items BEGIN
 UPDATE variants SET stock = stock + OLD.quantity WHERE id = OLD.variant_id;
END;
