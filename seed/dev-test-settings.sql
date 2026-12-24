-- LOCAL TESTING ONLY. These are NOT the owner's prices. Never run against the live database.
-- The owner sets real custom prices and shipping rates in /admin/settings.
INSERT OR REPLACE INTO settings (key, value) VALUES
 ('custom_price_plate', '4800'),
 ('custom_price_cup', '4200'),
 ('shipping_rates', '[{"id":"test1","label":"TEST shipping rate","cents":1500,"provinces":[],"freeOverCents":null}]'),
 ('tax_enabled', '1');
