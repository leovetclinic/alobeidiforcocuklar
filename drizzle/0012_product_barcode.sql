ALTER TABLE products ADD COLUMN barcode text;
CREATE UNIQUE INDEX IF NOT EXISTS products_barcode_unique ON products(barcode);
