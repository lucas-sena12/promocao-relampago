-- 0004 — foto da oferta (espelha a migração original 0004_add_deal_image_blob_key.sql)
-- No original a foto fica em image_blob_key (blob interno do Muse, sem uso fora
-- dele). Aqui a foto é uma URL pública (ex.: imagem da Amazon), guardada em
-- image_url, para o card da oferta na área do assinante.
-- Ofertas sem foto ficam com image_url vazio e o card simplesmente não mostra imagem.
ALTER TABLE deals ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
