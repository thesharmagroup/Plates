CREATE TABLE products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  words TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('plate','cup')),
  pattern TEXT NOT NULL,
  ink TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  sale_price_cents INTEGER,
  photos TEXT NOT NULL DEFAULT '[]',        -- JSON array of R2 keys, max 5; [0] main, [1] hover
  christmas INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  is_new INTEGER NOT NULL DEFAULT 1,
  sold INTEGER NOT NULL DEFAULT 0,
  added_at INTEGER NOT NULL,               -- unix ms
  hold_until INTEGER,                      -- unix ms; held during checkout
  hold_order TEXT,
  is_sample INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX products_added ON products(added_at);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','new','making','shipped','cancelled')),
  stripe_session_id TEXT UNIQUE,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  address TEXT NOT NULL,                   -- JSON
  shipping_label TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX orders_created ON orders(created_at);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,
  custom INTEGER NOT NULL DEFAULT 0,
  words TEXT NOT NULL,
  kind TEXT NOT NULL,
  pattern TEXT NOT NULL,
  ink TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL,
  photo TEXT
);

CREATE TABLE admin_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE login_failures (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE email_log (id INTEGER PRIMARY KEY AUTOINCREMENT, to_addr TEXT, subject TEXT, body TEXT, status TEXT, at INTEGER);
