-- 0002 — ofertas e assinantes (espelha a migração original 0002)
CREATE TABLE IF NOT EXISTS deals (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  store TEXT NOT NULL DEFAULT '',
  old_price_cents INTEGER,
  price_cents INTEGER NOT NULL,
  coupon TEXT DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS subscribers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  whatsapp TEXT DEFAULT '',
  plan_slug TEXT NOT NULL DEFAULT 'mensal',
  status TEXT NOT NULL DEFAULT 'inativo',
  notes TEXT DEFAULT '',
  activated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
-- Unicidade de e-mail imposta no banco (endurecimento antes de abrir ao público)
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email_unique ON subscribers (email);
