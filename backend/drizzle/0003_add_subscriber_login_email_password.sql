-- 0003 — login do assinante + sessões (espelha a migração original 0003)
-- email e password_hash já existem em 0002; aqui garantimos o índice único
-- e criamos a tabela de sessões para revogação de token.
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email_unique_0003 ON subscribers (email);
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
