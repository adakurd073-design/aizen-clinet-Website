CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL,
  status TEXT NOT NULL,            -- pending, paid, failed, expired, review
  test INTEGER NOT NULL,           -- 1 = no real money moved
  method TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  delivery INTEGER NOT NULL,
  address TEXT NOT NULL,
  items TEXT NOT NULL,             -- JSON [{id,name,size,qty,price}]
  total INTEGER NOT NULL,          -- IQD
  ref TEXT,                        -- provider's payment id
  pay TEXT,                        -- JSON shown to the customer (FIB code, links)
  checked INTEGER NOT NULL DEFAULT 0,
  done INTEGER NOT NULL DEFAULT 0  -- 1 = handed over to the customer
);
CREATE INDEX IF NOT EXISTS orders_created ON orders (created);
CREATE INDEX IF NOT EXISTS orders_status ON orders (status, created);
